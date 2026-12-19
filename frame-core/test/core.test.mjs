import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { canonical, sha256, generateKeys, newPayload, signFrame, inspectFrame, frameId, validatePayload, validatePolicy } from '../core.mjs';
import { openRegistry, registerFrame, resolveFrame, auditRegistry } from '../registry.mjs';

const keys=generateKeys();
const draft={registry:'pilot-a',author:'test-author',event:'Declare a synthetic record',intent:'test',value:'integrity',
  time:'2026-01-01T00:00:00.000Z',evidenceDigests:[sha256('synthetic evidence')]};
const authorized={registry:'pilot-a',halt:false,keys:[{author:draft.author,keyId:keys.keyId,
  publicKeyPem:keys.publicKeyPem,status:'active',scopes:['REGISTER_FRAME']}]};
const packet=()=>signFrame(newPayload(draft,keys.publicKeyPem),keys.privateKeyPem);
const policy=()=>structuredClone(authorized);
const register=(db,p=packet(),pol=authorized)=>registerFrame(db,p,()=>pol);
function inMemory(fn){const db=openRegistry(':memory:');try{return fn(db);}finally{db.close();}}

test('deterministic restricted serialization and SHA-256 known vector',()=>{
  assert.equal(canonical({z:'a',a:['b',{z:'é',a:'x'}]}),'{"a":["b",{"a":"x","z":"é"}],"z":"a"}');
  assert.equal(sha256('abc'),'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  assert.throws(()=>canonical('\ud800'),/Unicode/);
  assert.throws(()=>canonical(2),/unsupported/);
});
test('signature validates against independently configured public key',()=>{
  const result=inspectFrame(packet(),authorized);
  assert.equal(result.signatureValid,true);
  assert.equal(result.digestMatches,true);
  assert.equal(result.eligibleForRegistration,true);
  assert.equal(result.identityIndependentlyVerified,false);
  assert.equal(result.independentlyWitnessed,false);
  assert.equal(result.evidenceBytesVerified,false);
});
test('property order does not change signed bytes',()=>{
  const p=packet();
  p.payload=Object.fromEntries(Object.entries(p.payload).reverse());
  assert.equal(inspectFrame(p,authorized).eligibleForRegistration,true);
});
test('tampering cannot pass even with digest recomputed',()=>inMemory(db=>{
  const p=packet();p.payload.event='modified';
  assert.equal(inspectFrame(p,authorized).digestMatches,false);
  p.digest=sha256(canonical(p.payload));
  assert.equal(inspectFrame(p,authorized).digestMatches,true);
  assert.equal(inspectFrame(p,authorized).signatureValid,false);
  assert.throws(()=>register(db,p),/denied/);
}));
test('altered signature denied',()=>inMemory(db=>{
  const p=packet();p.signature=(p.signature[0]==='0'?'1':'0')+p.signature.slice(1);
  assert.throws(()=>register(db,p),/denied/);
}));
test('untrusted self-generated key cannot register',()=>inMemory(db=>{
  const other=generateKeys();
  const p=signFrame(newPayload(draft,other.publicKeyPem),other.privateKeyPem);
  assert.throws(()=>register(db,p),/denied/);
}));
test('known key cannot claim a different author',()=>inMemory(db=>{
  const p=signFrame(newPayload({...draft,author:'another-human'},keys.publicKeyPem),keys.privateKeyPem);
  assert.equal(inspectFrame(p,authorized).signatureValid,true);
  assert.throws(()=>register(db,p),/denied/);
}));
test('wrong registry is denied',()=>inMemory(db=>{
  const p=signFrame(newPayload({...draft,registry:'pilot-b'},keys.publicKeyPem),keys.privateKeyPem);
  assert.throws(()=>register(db,p),/denied/);
}));
test('HALT denies subsequent registration and resumption requires operator policy',()=>inMemory(db=>{
  const pol=policy();
  register(db);
  pol.halt=true;
  assert.throws(()=>register(db,packet(),pol),/denied/);
  assert.equal(auditRegistry(db).count,1);
  pol.halt=false;register(db,packet(),pol);
  assert.equal(auditRegistry(db).count,2);
}));
test('revocation preserves signature validity but removes enrollment eligibility',()=>inMemory(db=>{
  const p=packet(), pol=policy();pol.keys[0].status='revoked';
  assert.equal(inspectFrame(p,pol).signatureValid,true);
  assert.equal(inspectFrame(p,pol).eligibleForRegistration,false);
  assert.throws(()=>register(db,p,pol),/denied/);
}));
test('missing scope denies registration',()=>inMemory(db=>{
  const pol=policy();pol.keys[0].scopes=[];
  assert.throws(()=>register(db,packet(),pol),/denied/);
}));
test('policy read failure is fail-closed and transaction rolls back',()=>inMemory(db=>{
  assert.throws(()=>registerFrame(db,packet(),()=>{throw new Error('policy unavailable');}),/unavailable/);
  assert.equal(auditRegistry(db).count,0);
  register(db);assert.equal(auditRegistry(db).count,1);
}));
test('invalid policy registration blocks and no private keys accepted as trust keys',()=>{
  const pol=policy();pol.keys.push(pol.keys[0]);
  assert.throws(()=>validatePolicy(pol),/duplicate/);
  const p=policy();p.keys[0].publicKeyPem=keys.privateKeyPem;
  assert.throws(()=>validatePolicy(p),/public key/);
});
test('invalid profile, dates, evidence and unknown fields rejected',()=>{
  const p=packet().payload;
  assert.throws(()=>validatePayload({...p,profile:'unknown'}),/profile/);
  assert.throws(()=>validatePayload({...p,time:'2026-02-30T00:00:00.000Z'}),/time/);
  assert.throws(()=>validatePayload({...p,evidenceDigests:['wrong']}),/digest/);
  assert.throws(()=>validatePayload({...p,evidenceDigests:[p.evidenceDigests[0],p.evidenceDigests[0]]}),/duplicate/);
  assert.throws(()=>validatePayload({...p,extra:'x'}),/fields/);
  assert.throws(()=>validatePayload({...p,event:'\ud800'}),/invalid/);
});
test('registry resolves exact signed packet and rejects replay',()=>inMemory(db=>{
  const p=packet(),r=register(db,p);
  assert.equal(r.frameId,frameId(p));
  assert.deepEqual(resolveFrame(db,r.frameId).packet,p);
  assert.equal(resolveFrame(db,r.frameId).receipt.integrityMatches,true);
  assert.throws(()=>register(db,p),/UNIQUE/);
  assert.equal(auditRegistry(db).count,1);
}));
test('nonce cannot be replayed with changed content',()=>inMemory(db=>{
  const p=packet();register(db,p);
  const second=signFrame(newPayload({...draft,event:'second distinct content'},keys.publicKeyPem,p.payload.nonce),keys.privateKeyPem);
  assert.throws(()=>register(db,second),/UNIQUE/);
}));
test('ordinary mutation and deletion blocked by SQLite append-only triggers',()=>inMemory(db=>{
  register(db);
  assert.throws(()=>db.exec("UPDATE frame_log SET received_at='changed'"),/append-only/);
  assert.throws(()=>db.exec('DELETE FROM frame_log'),/append-only/);
}));
test('receipt-chain audit detects privileged alteration of an existing packet',()=>inMemory(db=>{
  register(db);register(db);
  db.exec('DROP TRIGGER frame_log_no_update');
  db.exec("UPDATE frame_log SET receipt_digest='broken' WHERE seq=1");
  assert.throws(()=>auditRegistry(db),/integrity failure/);
  assert.throws(()=>register(db),/integrity failure/);
}));
test('durability and receipt chain after close/reopen',()=>{
  const dir=mkdtempSync(join(tmpdir(),'frame-core-'));
  try{
    let db=openRegistry(join(dir,'registry.sqlite'));const p=packet();const r=register(db,p);db.close();
    db=openRegistry(join(dir,'registry.sqlite'));
    assert.deepEqual(resolveFrame(db,r.frameId).packet,p);register(db);
    assert.equal(auditRegistry(db).count,2);db.close();
  }finally{rmSync(dir,{recursive:true,force:true});}
});
test('full CLI keygen, provision, sign, verify, register, resolve, audit lifecycle',()=>{
  const dir=mkdtempSync(join(tmpdir(),'frame-cli-'));
  function cli(...args){
    const r=spawnSync(process.execPath,[resolve('cli.mjs'),...args],{encoding:'utf8'});
    assert.equal(r.status,0,r.stderr);return JSON.parse(r.stdout);
  }
  try{
    const kd=join(dir,'keys');cli('keygen',kd);
    const pub=join(kd,'signer-public.pem'),priv=join(kd,'signer-private.pem');
    assert.equal(statSync(priv).mode & 0o777,0o600);
    const entry=cli('trust-entry',draft.author,pub);
    const pp=join(dir,'policy.json'), dp=join(dir,'draft.json'), pkt=join(dir,'packet.json'), db=join(dir,'registry.sqlite');
    writeFileSync(pp,JSON.stringify({registry:draft.registry,halt:false,keys:[entry]}));
    writeFileSync(dp,JSON.stringify(draft));
    cli('sign',dp,pub,priv,pkt);
    assert.equal(cli('verify',pkt,pp).eligibleForRegistration,true);
    const receipt=cli('register',db,pp,pkt);
    assert.deepEqual(cli('resolve',db,receipt.frameId).packet,JSON.parse(readFileSync(pkt,'utf8')));
    assert.equal(cli('audit',db).count,1);
  }finally{rmSync(dir,{recursive:true,force:true});}
});
