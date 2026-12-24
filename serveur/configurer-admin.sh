#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
read -rp "Email admin : " E
read -rsp "Mot de passe admin (8 min) : " M; echo
read -rsp "Mot de passe de déverrouillage (8 min, différent) : " D; echo
[[ $E == *@* && ${#M} -ge 8 && ${#D} -ge 8 && $M != "$D" ]] || { echo "Valeurs refusées, recommencez."; exit 1; }
E="$E" M="$M" D="$D" node << 'JS'
const crypto = require('crypto'), fs = require('fs');
const h = m => { const s = crypto.randomBytes(16).toString('hex'); return s + ':' + crypto.scryptSync(m, s, 64).toString('hex'); };
const { E, M, D } = process.env;
fs.writeFileSync('admin.json', JSON.stringify({ email: E.trim().toLowerCase(), mdp: h(M), deverrou: h(D) }), { mode: 0o600 });
fs.rmSync('verrou.json', { force: true });
JS
echo "Admin configuré."
