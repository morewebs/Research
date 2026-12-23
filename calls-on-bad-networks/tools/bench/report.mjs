const s = (ms) => (ms === undefined || ms === null ? '' : ms >= 1000 ? (ms / 1000).toFixed(1) + ' s' : Math.round(ms) + ' ms');
const p = (x) => (x === undefined || x === null ? '' : x + '%');
const pair = (a, b, f) => (a === undefined && b === undefined ? '' : `${f(a)} / ${f(b)}`);
const vid = (m, k) => (m[k + 'Fps'] === undefined ? '' : `${m[k + 'Fps']} fps ${m[k + 'Width']}p-wide, frozen ${m[k + 'Freeze']}%`.replace('p-wide', ' wide'));

export function report(run) {
  const rows = run.results.map((r) => {
    const m = r.metrics;
    const failed = (r.checks || []).filter((c) => !c.pass).map((c) => `${c.metric} ${c.value} (${c.op}${c.limit})`);
    const back = m.soundBackMedianMs !== undefined ? `${s(m.soundBackMedianMs)} med, ${s(m.soundBackWorstMs)} worst (n=${m.reps})` : s(m.recoverMs);
    return [r.id, r.pass ? 'PASS' : '**FAIL**', s(m.joinMs), pair(m.inAudible, m.outAudible, p), pair(m.inConceal, m.outConceal, p), pair(m.inSilenceMs, m.outSilenceMs, s),
      back, vid(m, 'share'), vid(m, 'cam'), pair(m.othersAudible, m.othersSilenceMs, (x) => x ?? ''), m.manual ?? '', r.error || failed.join(', ')];
  });
  const head = ['scenario', 'result', 'join', 'audible in/out', 'concealed in/out', 'longest silence in/out', 'recovery', 'share', 'camera', 'others audible% / silence ms', 'taps by hand', 'failed checks'];
  const n = run.results.filter((r) => r.pass).length;
  const checks = run.results.flatMap((r) => r.checks || []);
  return `# ${run.name} (${run.mode}, ${run.minutes} min)\n\n**${n}/${run.results.length} scenarios pass, ${checks.filter((c) => c.pass).length}/${checks.length} checks pass.** Thresholds are suggestions (thresholds.json).\n\n` +
    [head, head.map(() => '---'), ...rows].map((r) => '| ' + r.join(' | ') + ' |').join('\n') +
    '\n\n' + run.results.filter((r) => r.notes.length || r.path).map((r) => `- ${r.id}: carried over ${r.path || 'nothing'}${r.metrics.sendKbps ? `; impaired person's encoder ${r.metrics.sendWidth} wide ${r.metrics.sendFps} fps ${r.metrics.sendKbps} kbit/s, limited by ${r.metrics.sendLimit}` : ''}${r.notes.length ? '; ' + r.notes.join('; ') : ''}`).join('\n') + '\n';
}
