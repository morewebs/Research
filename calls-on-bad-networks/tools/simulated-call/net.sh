#!/bin/bash
# net.sh up name idx down up delay jitter loss | move name idx | cut name | back name | off
case $1 in
up) n=$2; i=$3; ip netns del lt$n 2>/dev/null; ip link del lth$n 2>/dev/null
 ip netns add lt$n; ip link add lth$n type veth peer name e0 netns lt$n; ip addr add 10.77.$i.1/24 dev lth$n; ip link set lth$n up
 ip -n lt$n addr add 10.77.$i.2/24 dev e0; ip -n lt$n link set e0 up; ip -n lt$n link set lo up; ip -n lt$n route add default via 10.77.$i.1
 tc qdisc add dev lth$n root netem limit 150 delay ${6}ms ${7}ms distribution normal loss $8% rate ${4}mbit
 ip netns exec lt$n tc qdisc add dev e0 root netem limit 150 delay ${6}ms ${7}ms distribution normal loss $8% rate ${5}mbit
 iptables -t nat -C POSTROUTING -s 10.77.0.0/16 ! -d 10.77.0.0/16 -j MASQUERADE 2>/dev/null || iptables -t nat -A POSTROUTING -s 10.77.0.0/16 ! -d 10.77.0.0/16 -j MASQUERADE
 iptables -C FORWARD -s 10.77.0.0/16 -j ACCEPT 2>/dev/null || { iptables -I FORWARD -s 10.77.0.0/16 -j ACCEPT; iptables -I FORWARD -d 10.77.0.0/16 -j ACCEPT; } ;;
gone) ip -n lt$2 addr flush dev e0 scope global ;;
new) ip -n lt$2 addr add 10.77.$3.$4/24 dev e0; ip -n lt$2 route replace default via 10.77.$3.1 ;;
cut) ip -n lt$2 link set e0 down ;;
back) ip -n lt$2 link set e0 up; ip -n lt$2 route replace default via 10.77.$3.1 ;;
off) for n in $(ip netns list | grep -o '^lt[a-z0-9]*'); do ip netns del $n; done; iptables -t nat -D POSTROUTING -s 10.77.0.0/16 ! -d 10.77.0.0/16 -j MASQUERADE 2>/dev/null; iptables -D FORWARD -s 10.77.0.0/16 -j ACCEPT 2>/dev/null; iptables -D FORWARD -d 10.77.0.0/16 -j ACCEPT 2>/dev/null ;;
esac
