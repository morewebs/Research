"""app bench lab (runs in WSL). Owns the app server, the static site and the per-person impaired links.

Every person has their own ports, so one person can be impaired while the others are untouched:
  web/signalling + ICE-TCP + TURN-TCP : TCP 538x   (told apart by the first bytes)
  SFU media over UDP                  : UDP 538x
  TURN/STUN over UDP                  : UDP TURN_PORTS[x]   (Chrome needs a different address than the SFU)
Signalling is rewritten so the browser only ever learns those addresses. Nothing host-wide is changed.
Control: one JSON command per line on stdin, one JSON reply per line on stdout. EOF on stdin stops everything.
"""
import asyncio, gzip, json, mimetypes, os, random, re, shutil, signal, struct, subprocess, sys, zlib

WEB_PORTS = [5380, 5381, 5382, 5383]
TURN_PORTS = [18380, 18383, 18384, 5384]
S_HTTP, S_TURN, S_SFU_UDP, S_SFU_TCP = 18380, 18381, 18382, 18383
COOKIE = b'\x21\x12\xa4\x42'
SITE, SERVER, IP = sys.argv[1], sys.argv[2], sys.argv[3]
RUN = '/dev/shm/call-bench-%d' % os.getpid()
OPS = os.environ.get('BENCH_TOKEN', 'bench')
MSS = 1400
# TCP retransmission instants after a path goes dark (exponential backoff), seconds from the start of the outage
RTO_POINTS = [0.2, 0.6, 1.4, 3.0, 6.2, 12.6, 25.4, 51.0, 102.0]


def now():
    return asyncio.get_running_loop().time()


class Direction:
    """One direction of one person's access link: a serial bottleneck shared by all their flows."""

    def __init__(self, seed):
        self.seed = seed
        self.reset()

    def reset(self):
        self.rate = 0          # kbit/s, 0 = unlimited
        self.delay = 0.0       # seconds, one way
        self.jitter = 0.0
        self.loss = 0.0
        self.burst = 0.0       # length of a loss burst, seconds
        self.every = 0.0       # mean distance between bursts
        self.queue = 0.3       # bottleneck buffer, seconds
        self.free = 0.0
        self.burst_at = self.burst_end = 0.0
        self.rng = random.Random(self.seed)
        self.pkts = self.bytes = self.lost = self.tail = 0

    def set(self, p):
        self.reset()
        self.rate = p.get('rate', 0)
        self.delay = p.get('delay', 0) / 1000
        self.jitter = p.get('jitter', 0) / 1000
        self.loss = p.get('loss', 0)
        self.burst = p.get('burst', 0) / 1000
        self.every = p.get('every', 0) / 1000
        self.queue = p.get('queue', 300) / 1000

    def lose(self):
        t = now()
        if self.burst:
            if not self.burst_at:
                self.burst_at = t + self.rng.uniform(0.5, 1.5) * self.every
            if t >= self.burst_at:
                self.burst_end = self.burst_at + self.burst
                self.burst_at = self.burst_end + self.rng.uniform(0.5, 1.5) * (self.every - self.burst)
            if t < self.burst_end:
                return True
        return self.loss > 0 and self.rng.random() < self.loss

    def serialize(self, size):
        t = now()
        start = max(t, self.free)
        self.free = start + (size * 8 / (self.rate * 1000) if self.rate else 0)
        return self.free

    def backlog(self):
        return max(0.0, self.free - now())


class Person:
    def __init__(self, i):
        self.i = i
        self.up, self.down = Direction(1000 + i), Direction(2000 + i)
        self.epoch = 0
        self.block_udp = False
        self.dark = False
        self.dark_at = 0.0
        self.resume_at = 0.0
        self.carried = dict.fromkeys(('udp-sfu', 'udp-turn', 'tcp-sfu', 'tcp-turn'), 0)   # bytes that got through

    def set(self, p):
        self.up.set(p.get('up', {}))
        self.down.set(p.get('down', {}))
        self.block_udp = bool(p.get('blockUdp'))
        dark = bool(p.get('dark'))
        if dark and not self.dark:
            self.dark_at = now()
        if self.dark and not dark:
            gone = now() - self.dark_at
            self.resume_at = self.dark_at + next((x for x in RTO_POINTS if x >= gone), gone)
        self.dark = dark


PEOPLE = [Person(i) for i in range(len(WEB_PORTS))]


class Pipe:
    """Ordered TCP bytes through a Direction. Loss shows up as retransmission stalls, never as missing bytes."""

    def __init__(self, person, direction, deliver, close):
        self.person, self.d, self.deliver, self.close = person, direction, deliver, close
        self.epoch = person.epoch if person else 0
        self.q = []
        self.timer = None
        self.last = 0.0
        self.source = None
        self.paused = False

    def push(self, data):
        if self.person is None:
            self.deliver(data)
            return
        if self.person.epoch != self.epoch:
            if data[:4] in (b'GET ', b'POST'):
                print('request lost on a dead connection:', data.split(b' HTTP/')[0][:90].decode('latin1'), 'person', self.person.i, file=sys.stderr, flush=True)
            return                                  # this path is dead: bytes vanish, no FIN
        d = self.d
        for i in range(0, len(data), MSS):
            seg = data[i:i + MSS]
            t = d.serialize(len(seg) + 40) + d.delay + d.rng.uniform(-d.jitter, d.jitter)
            rto, tries = max(0.2, 2 * d.delay + 0.1), 0
            while tries < 6 and d.lose():
                t += rto
                rto *= 2
                tries += 1
                d.lost += 1
            self.last = max(self.last, t)
            self.q.append((self.last, seg))
            d.pkts += 1
            d.bytes += len(seg)
        self.arm()
        if self.source and not self.paused and d.backlog() > d.queue:
            self.paused = True
            self.source.pause_reading()
            asyncio.get_running_loop().call_later(d.backlog() - d.queue / 2, self.resume)

    def resume(self):
        self.paused = False
        try:
            self.source.resume_reading()
        except Exception:
            pass

    def end(self):
        if self.person is None:
            self.close()
            return
        if self.person.epoch != self.epoch:
            return
        self.last = max(self.last, now() + self.d.delay)
        self.q.append((self.last, None))
        self.arm()

    def arm(self):
        if self.timer is None and self.q:
            self.timer = asyncio.get_running_loop().call_at(self.q[0][0], self.fire)

    def fire(self):
        self.timer = None
        p = self.person
        if p.epoch != self.epoch:
            self.q.clear()
            return
        t = now()
        if p.dark or t < p.resume_at:
            self.timer = asyncio.get_running_loop().call_at(t + 0.05 if p.dark else p.resume_at, self.fire)
            return
        while self.q and self.q[0][0] <= t + 0.001:
            _, seg = self.q.pop(0)
            if seg is None:
                self.close()
            else:
                self.deliver(seg)
        self.arm()


# ---------------------------------------------------------------- UDP
T = {}
C = {}
def tap(person, way, addr, data):
    if person is None:
        return
    k = C.setdefault((person.i, way), [0, 0, 0, 0.0, set()])
    k[0] += 1
    k[1] += len(data)
    k[4].add(addr[1])
    if len(data) >= 20 and data[4:8] == b'\x21\x12\xa4\x42':
        k[2] += 1
        if way == 'up':
            T[data[8:20]] = now()
        else:
            a = T.pop(data[8:20], None)
            if a:
                k[3] = max(k[3], now() - a)


def tapped():
    import time
    out = ' | '.join('%d%s %dp %dB stun%d ans%dms ports%s' % (i, w, k[0], k[1], k[2], k[3] * 1000, ','.join(map(str, sorted(k[4])))) for (i, w), k in sorted(C.items()))
    C.clear()
    open('/dev/shm/lab-lag.txt', 'a').write('TAP %s unanswered %d %s\n' % (time.strftime('%H:%M:%S', time.gmtime()), len(T), out))


def udp_send(person, direction, epoch, size, fn):
    if person is None:
        fn()
        return
    d = direction
    if person.epoch != epoch or person.dark or person.block_udp:
        return
    if d.lose():
        d.lost += 1
        return
    if d.backlog() > d.queue:
        d.tail += 1
        return
    t = d.serialize(size + 28) + d.delay + d.rng.uniform(-d.jitter, d.jitter)
    d.pkts += 1
    d.bytes += size
    loop = asyncio.get_running_loop()

    def go():
        if person.epoch == epoch and not person.dark and not person.block_udp:
            fn()
    loop.call_at(max(t, loop.time()), go)


class Upstream(asyncio.DatagramProtocol):
    def __init__(self, listener, person, addr):
        self.listener, self.person, self.addr = listener, person, addr
        self.kind = 'udp-turn' if listener.target == S_TURN else 'udp-sfu'
        self.epoch = person.epoch if person else 0
        self.transport = None
        self.pending = []

    def connection_made(self, t):
        self.transport = t
        for x in self.pending:
            t.sendto(x)
        self.pending = []

    def send(self, data):
        if self.transport:
            self.transport.sendto(data)
        else:
            self.pending.append(data)

    def datagram_received(self, data, _):
        tap(self.person, 'down', self.addr, data)
        def go():
            if self.person:
                self.person.carried[self.kind] += len(data)
            self.listener.transport.sendto(data, self.addr)
        udp_send(self.person, self.person and self.person.down, self.epoch, len(data), go)

    def error_received(self, e):
        pass


class Listener(asyncio.DatagramProtocol):
    def __init__(self, person, target):
        self.person, self.target = person, target
        self.flows = {}
        self.sink = {}

    def connection_made(self, t):
        self.transport = t
        s = t.get_extra_info('socket')
        s.setsockopt(1, 8, 4 << 20)
        s.setsockopt(1, 7, 4 << 20)

    def error_received(self, e):
        pass

    def datagram_received(self, data, addr):
        person = None if addr[0] == IP else self.person     # the TURN relay talking to the SFU stays unimpaired
        tap(person, 'up', addr, data)
        if data[:2] == b'BN':
            self.bench(data, addr)
            return
        f = self.flows.get(addr)
        if f is None:
            f = self.flows[addr] = Upstream(self, person, addr)
            loop = asyncio.get_running_loop()
            loop.create_task(loop.create_datagram_endpoint(lambda: f, remote_addr=(IP, self.target)))
        def go():
            if person:
                person.carried[f.kind] += len(data)
            f.send(data)
        udp_send(person, person and person.up, f.epoch, len(data), go)

    # self test traffic: E echo, U upload (counted), Q report, D download request
    def bench(self, data, addr):
        p = self.person
        kind = data[2:3]
        down = lambda b: udp_send(p, p.down, p.epoch, len(b), lambda: self.transport.sendto(b, addr))

        def arrive():
            if kind == b'E':
                down(data)
            elif kind == b'U':
                c = self.sink.setdefault(addr, [0, 0, now(), now()])
                c[0] += 1
                c[1] += len(data)
                c[3] = now()
            elif kind == b'Q':
                c = self.sink.pop(addr, [0, 0, 0, 0])
                self.transport.sendto(json.dumps({'n': c[0], 'bytes': c[1], 'secs': c[3] - c[2]}).encode(), addr)
            elif kind == b'D':
                n, size, gap = struct.unpack('!III', data[3:15])
                loop = asyncio.get_running_loop()
                for i in range(n):
                    loop.call_later(i * gap / 1e6, down, b'BNd' + struct.pack('!I', i) + bytes(size - 7))
        if kind in (b'Q', b'D'):
            arrive()
        else:
            udp_send(p, p.up, p.epoch, len(data), arrive)


# ---------------------------------------------------------------- TCP
class Far(asyncio.Protocol):
    """Connection from the lab to the real server (ICE-TCP or TURN-TCP)."""

    def __init__(self, near):
        self.near = near
        self.transport = None

    def connection_made(self, t):
        self.transport = t
        for x in self.near.pending:
            t.write(x)
        self.near.pending = []
        self.near.down.source = t

    def data_received(self, d):
        self.near.count(len(d))
        self.near.down.push(d)

    def connection_lost(self, e):
        self.near.down.end()


class Near(asyncio.Protocol):
    """Connection from the browser."""

    def __init__(self, person):
        self.port_person = person

    def connection_made(self, t):
        self.transport = t
        peer = t.get_extra_info('peername')[0]
        self.person = None if peer == IP else self.port_person
        p = self.person
        self.up = Pipe(p, p and p.up, self.arrived, self.up_end)
        self.down = Pipe(p, p and p.down, self.write, t.close)
        self.up.source = t
        self.far = None
        self.kind = None
        self.pending = []
        self.head = b''

    def count(self, n):
        if self.person:
            self.person.carried['tcp-turn' if self.port == S_TURN else 'tcp-sfu'] += n

    def write(self, b):
        if not self.transport.is_closing():
            self.transport.write(b)

    def data_received(self, d):
        self.up.push(d)

    def arrived(self, d):
        if self.kind is None:
            self.head += d
            if len(self.head) < 10:
                return
            d, self.head = self.head, b''
            if d[:4] in (b'GET ', b'POST', b'PATC', b'PUT ', b'DELE', b'OPTI', b'HEAD'):
                self.kind = 'http'
                self.reader = asyncio.StreamReader(limit=1 << 22)
                asyncio.get_running_loop().create_task(http(self))
            elif d[:5] == b'BENCH':
                self.kind = 'bench'
                self.got, self.want = 0, None
            else:
                self.kind = 'raw'
                self.port = S_TURN if d[4:8] == COOKIE else S_SFU_TCP
                asyncio.get_running_loop().create_task(self.open(self.port))
        if self.kind == 'http':
            self.reader.feed_data(d)
        elif self.kind == 'bench':
            self.bench(d)
        elif self.far and self.far.transport:
            self.count(len(d))
            self.far.transport.write(d)
        else:
            self.pending.append(d)

    def bench(self, d):
        if self.want is None:
            line, _, d = d.partition(b'\n')
            _, mode, n = line.split()
            self.want = int(n)
            if mode == b'D':
                self.down.push(bytes(self.want))
                self.want = -1
        self.got += len(d)
        if self.want > 0 and self.got >= self.want:
            self.down.push(b'OK\n')
            self.want = -1

    async def open(self, port):
        try:
            _, self.far = await asyncio.get_running_loop().create_connection(lambda: Far(self), IP, port)
        except OSError:
            self.down.end()

    def up_end(self):
        if self.kind == 'http':
            self.reader.feed_eof()
        elif self.far and self.far.transport:
            self.far.transport.close()

    def connection_lost(self, e):
        if hasattr(self, 'up'):
            self.up.end()


# ---------------------------------------------------------------- HTTP, WebSocket, static site
STATIC = {}


def load_site():
    root = os.path.join(SITE, 'dist')
    for base, _, files in os.walk(root):
        for f in files:
            path = os.path.join(base, f)
            url = '/' + os.path.relpath(path, root).replace(os.sep, '/')
            body = open(path, 'rb').read()
            ctype = mimetypes.guess_type(f)[0] or 'application/octet-stream'
            if f.endswith('.js'):
                ctype = 'text/javascript'
            gz = gzip.compress(body, 6) if re.search(r'\.(js|css|html|svg|json)$', f) else None
            STATIC[url] = (body, gz, ctype)


def rewrite_sdp(sdp, port):
    sdp = re.sub(r'(?im)^(a=candidate:\S+ \d+ udp \d+ \S+) %d ' % S_SFU_UDP, r'\g<1> %d ' % port, sdp)
    return re.sub(r'(?im)^(a=candidate:\S+ \d+ tcp \d+ \S+) %d ' % S_SFU_TCP, r'\g<1> %d ' % port, sdp)


def walk(o, fn):
    if isinstance(o, dict):
        return {k: (fn(v) if k == 'sdp' and isinstance(v, str) else walk(v, fn)) for k, v in o.items()}
    if isinstance(o, list):
        return [walk(v, fn) for v in o]
    return o


def from_browser(text):
    try:
        m = json.loads(text)
    except ValueError:
        return text
    if m.get('type') == 'ice_candidate':
        return None                 # the server must only ever see the lab as the peer
    if 'sdp' in m:
        m['sdp'] = re.sub(r'(?m)^a=(candidate:|end-of-candidates).*\r?\n', '', m['sdp'])
        return json.dumps(m, ensure_ascii=False)
    return text


def from_server(text, port):
    if 'candidate' not in text:
        return text
    return json.dumps(walk(json.loads(text), lambda s: rewrite_sdp(s, port)), ensure_ascii=False)


async def ws_pump(reader, write, change, mask):
    buf, first = b'', None
    while True:
        h = await reader.readexactly(2)
        fin, op, n = h[0] & 0x80, h[0] & 0x0f, h[1] & 0x7f
        if n == 126:
            n = struct.unpack('!H', await reader.readexactly(2))[0]
        elif n == 127:
            n = struct.unpack('!Q', await reader.readexactly(8))[0]
        key = await reader.readexactly(4) if h[1] & 0x80 else None
        data = await reader.readexactly(n)
        if key and n:
            data = (int.from_bytes(data, 'big') ^ int.from_bytes((key * (n // 4 + 1))[:n], 'big')).to_bytes(n, 'big')
        if op < 8:
            if op:
                first, buf = op, b''
            buf += data
            if not fin:
                continue
            op, data = first, buf
            if op == 1:
                text = change(data.decode())
                if text is None:
                    continue
                data = text.encode()
        n = len(data)
        m = 0x80 if mask else 0
        head = bytes([0x80 | op])
        head += bytes([m | n]) if n < 126 else (bytes([m | 126]) + struct.pack('!H', n) if n < 65536
                                                else bytes([m | 127]) + struct.pack('!Q', n))
        write(head + (b'\0\0\0\0' if mask else b'') + data)     # an all-zero mask leaves the payload as it is
        if op == 8:
            return


async def http(c):
    port = WEB_PORTS[c.port_person.i]
    try:
        while True:
            head = await c.reader.readuntil(b'\r\n\r\n')
            lines = head.decode('latin1').split('\r\n')
            method, path, _ = lines[0].split(' ', 2)
            headers = [tuple(x.split(': ', 1)) for x in lines[1:] if ': ' in x]
            h = {k.lower(): v for k, v in headers}
            body = await c.reader.readexactly(int(h.get('content-length', 0)))
            clean = path.split('?')[0]
            if h.get('upgrade', '').lower() == 'websocket':
                return await websocket(c, lines[0], headers, port)
            if re.match(r'^/(api|ws|health|live|ready|internal)(/|$)', clean):
                began = now()
                if method == 'POST' and 'auth' in clean:
                    print('->', clean, 'person', c.port_person.i, file=sys.stderr, flush=True)
                status, out_h, out = await forward(c, method, path, headers, body)
                if method == 'POST' and 'auth' in clean:
                    print('<-', clean, 'person', c.port_person.i, status, '%.1f s' % (now() - began), file=sys.stderr, flush=True)
                if clean == '/api/v1/network/ice-servers' or clean == '/api/v1/network/preflight':
                    t = TURN_PORTS[c.port_person.i]
                    out = out.replace(b':%d?transport=udp' % S_TURN, b':%d?transport=udp' % t)
                    out = out.replace(b':%d?transport=tcp' % S_TURN, b':%d?transport=tcp' % port)
                    out = re.sub(rb'(stun:[^":]+):%d' % S_TURN, rb'\1:%d' % t, out)
            else:
                body_, gz, ctype = STATIC.get(clean) or STATIC['/index.html']
                status, out, out_h = '200 OK', body_, [('Content-Type', ctype), (
                    'Cache-Control', 'public, max-age=31536000, immutable' if clean.startswith('/assets/') else 'no-cache')]
                if gz and 'gzip' in h.get('accept-encoding', ''):
                    out, out_h = gz, out_h + [('Content-Encoding', 'gzip')]
            res = 'HTTP/1.1 %s\r\n' % status + ''.join('%s: %s\r\n' % kv for kv in out_h)
            res += 'Content-Length: %d\r\n\r\n' % len(out)
            c.down.push(res.encode('latin1') + (out if method != 'HEAD' else b''))
    except (asyncio.IncompleteReadError, ConnectionError, ValueError, KeyError):
        c.down.end()


async def forward(c, method, path, headers, body):
    try:
        r, w = await asyncio.open_connection('127.0.0.1', S_HTTP)
    except OSError:
        return '502 Bad Gateway', [], b'{}'
    skip = ('connection', 'content-length', 'accept-encoding', 'x-app-client-ip', 'keep-alive')
    req = '%s %s HTTP/1.1\r\n' % (method, path) + ''.join('%s: %s\r\n' % (k, v) for k, v in headers if k.lower() not in skip)
    req += 'Connection: close\r\nContent-Length: %d\r\nX-App-Client-IP: 10.9.0.%d\r\n\r\n' % (len(body), c.port_person.i + 1)
    w.write(req.encode('latin1') + body)
    raw = await r.read()
    w.close()
    if not raw:
        return '502 Bad Gateway', [], b'{}'
    head, _, out = raw.partition(b'\r\n\r\n')
    lines = head.decode('latin1').split('\r\n')
    out_h = [tuple(x.split(': ', 1)) for x in lines[1:] if ': ' in x]
    if any(k.lower() == 'transfer-encoding' for k, _ in out_h):
        chunks, rest = [], out
        while rest:
            size, _, rest = rest.partition(b'\r\n')
            n = int(size.split(b';')[0] or b'0', 16)
            if not n:
                break
            chunks.append(rest[:n])
            rest = rest[n + 2:]
        out = b''.join(chunks)
    drop = ('content-length', 'transfer-encoding', 'connection')
    return lines[0].split(' ', 1)[1], [(k, v) for k, v in out_h if k.lower() not in drop], out


async def websocket(c, line, headers, port):
    try:
        r, w = await asyncio.open_connection('127.0.0.1', S_HTTP)
    except OSError:
        c.down.push(b'HTTP/1.1 502 Bad Gateway\r\nContent-Length: 0\r\n\r\n')
        return c.down.end()
    req = line + '\r\n' + ''.join('%s: %s\r\n' % kv for kv in headers if kv[0].lower() != 'sec-websocket-extensions')
    w.write((req + 'X-App-Client-IP: 10.9.0.%d\r\n\r\n' % (c.port_person.i + 1)).encode('latin1'))
    c.down.push(await r.readuntil(b'\r\n\r\n'))

    async def up():
        try:
            await ws_pump(c.reader, w.write, from_browser, True)
        except Exception:
            pass
        w.close()

    async def down():
        try:
            await ws_pump(r, c.down.push, lambda t: from_server(t, port), False)
        except Exception:
            pass
        c.down.end()
    await asyncio.gather(up(), down())


# ---------------------------------------------------------------- server and control
server = None


def start_server():
    global server
    env = dict(os.environ, APP_ENV='development', RUST_LOG='info', APP_HTTP_BIND='127.0.0.1:%d' % S_HTTP,
               APP_PUBLIC_BASE_URL='http://127.0.0.1:%d' % WEB_PORTS[0],
               APP_CORS_ORIGINS=','.join('http://127.0.0.1:%d' % p for p in WEB_PORTS),
               APP_TRUSTED_PROXY_IPS='127.0.0.1', APP_DATABASE_URL='sqlite://%s/db.sqlite?mode=rwc' % RUN,
               APP_JWT_SECRET=os.urandom(24).hex(), APP_OTP_PROVIDER='console',
               APP_TURN_ENABLED='true', APP_TURN_SECRET=os.urandom(24).hex(),
               APP_TURN_PUBLIC_IP=IP, APP_TURN_UDP_BIND='%s:%d' % (IP, S_TURN), APP_TURN_TCP_BIND='%s:%d' % (IP, S_TURN),
               APP_SFU_ENABLED='true', APP_SFU_PUBLIC_IP=IP, APP_SFU_UDP_BIND='%s:%d' % (IP, S_SFU_UDP),
               APP_SFU_TCP_BIND='%s:%d' % (IP, S_SFU_TCP), APP_LOCAL_STORAGE_DIR=RUN + '/files', APP_OPS_TOKEN=OPS)
    server = subprocess.Popen([RUN + '/app-server'], cwd=RUN, env=env, stdin=subprocess.DEVNULL,
                              stdout=open(RUN + '/server.log', 'ab'), stderr=subprocess.STDOUT)


def stop_server():
    if server and server.poll() is None:
        server.terminate()
        try:
            server.wait(5)
        except subprocess.TimeoutExpired:
            server.kill()
            server.wait()


async def wait_server():
    for _ in range(100):
        if server.poll() is not None:
            break
        try:
            _, w = await asyncio.open_connection('127.0.0.1', S_HTTP)
            w.close()
            return
        except OSError:
            await asyncio.sleep(0.1)
    raise RuntimeError('server did not start: ' + open(RUN + '/server.log', errors='replace').read()[-1500:])


async def command(m):
    c = m['cmd']
    if c == 'set':
        PEOPLE[m['person']].set(m.get('link', {}))
    elif c == 'flush':                       # network switch: every existing flow of this person goes silently dead
        PEOPLE[m['person']].epoch += 1
    elif c == 'restart':
        stop_server()
        await asyncio.sleep(m.get('down', 3))
        start_server()
        await wait_server()
    elif c == 'stats':
        return [p.carried for p in PEOPLE]


async def main():
    loop = asyncio.get_running_loop()
    os.makedirs(RUN)
    try:
        shutil.copy(SERVER, RUN + '/app-server')
        os.chmod(RUN + '/app-server', 0o755)
        load_site()
        for i, p in enumerate(PEOPLE):
            await loop.create_server(lambda p=p: Near(p), IP, WEB_PORTS[i])
            await loop.create_datagram_endpoint(lambda p=p: Listener(p, S_SFU_UDP), local_addr=(IP, WEB_PORTS[i]))
            await loop.create_datagram_endpoint(lambda p=p: Listener(p, S_TURN), local_addr=(IP, TURN_PORTS[i]))
        start_server()
        await wait_server()
        reader = asyncio.StreamReader()
        await loop.connect_read_pipe(lambda: asyncio.StreamReaderProtocol(reader), sys.stdin)
        print(json.dumps({'ready': True}), flush=True)

        async def run(m):
            try:
                print(json.dumps({'id': m['id'], 'out': await command(m)}), flush=True)
            except Exception as e:
                print(json.dumps({'id': m['id'], 'error': repr(e)}), flush=True)
        async def lag():
            while True:
                a = loop.time()
                await asyncio.sleep(0.02)
                if loop.time() - a > 0.12:
                    open('/dev/shm/lab-lag.txt', 'a').write('LAB %d ms\n' % ((loop.time() - a) * 1000))
        loop.create_task(lag())
        async def taps():
            while True:
                await asyncio.sleep(1)
                tapped()
        loop.create_task(taps())
        while True:
            line = await reader.readline()
            if not line:
                break
            loop.create_task(run(json.loads(line)))
    except Exception as e:
        print(json.dumps({'fatal': repr(e)}), flush=True)
    finally:
        stop_server()
        if os.path.exists(RUN + '/server.log'):
            sys.stderr.write(open(RUN + '/server.log', errors='replace').read()[-int(os.environ.get("TAIL", 3000)):])
        try:
            open('/dev/shm/lab-lag.txt', 'a').write(open(RUN + '/server.log', errors='replace').read() + 'END\n')
        except OSError:
            pass
        shutil.rmtree(RUN, ignore_errors=True)


asyncio.run(main())
