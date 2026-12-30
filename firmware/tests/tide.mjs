import assert from 'node:assert/strict'
import {parseTidePage} from '../server/tide.mjs'
const values=Array.from({length:24},(_,i)=>({Gio:i+'h',DoCao:i/10}))
const fixture='<input id="ngayThuyTrieu" value="16/12/2026"><script>chart.data = '+JSON.stringify(values)+';</script>'
assert.deepEqual(parseTidePage(fixture,'20261216'),values.map(v=>v.DoCao))
assert.throws(()=>parseTidePage(fixture,'20261217'))
assert.throws(()=>parseTidePage(fixture.replace('"Gio":"8h"','"Gio":"7h"'),'20261216'))
assert.throws(()=>parseTidePage(fixture.replace('"DoCao":2.3','"DoCao":null'),'20261216'))
console.log('Tide parser OK')
