import { createHash, createPublicKey, generateKeyPairSync, randomBytes, sign, verify } from 'node:crypto';

export const PROFILE = 'FRAME-CORE-PILOT-0.1';
const hex64 = /^[0-9a-f]{64}$/;
const hex32 = /^[0-9a-f]{32}$/;
const idPattern = /^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,127}$/;
const maxText = 8192;

export function assert(condition, message) {
  if (!condition) throw new Error(message);
}
function object(value, fields, label) {
  assert(value !== null && typeof value === 'object' && !Array.isArray(value)
    && Object.getPrototypeOf(value) === Object.prototype, label + ' must be a plain object');
  assert(Object.keys(value).length === fields.length && fields.every(field => Object.hasOwn(value, field)), label + ' fields invalid');
}
function text(value, label, max = maxText) {
  assert(typeof value === 'string' && value.length > 0 && value.length <= max
    && value.isWellFormed() && value.trim().length > 0, label + ' invalid');
}
function identifier(value, label) {
  text(value, label, 128);
  assert(idPattern.test(value), label + ' invalid');
}
function utc(value) {
  assert(typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value)
    && Number.isFinite(Date.parse(value)) && new Date(value).toISOString() === value, 'time must be canonical UTC');
}
function digest(value, label) {
  assert(typeof value === 'string' && hex64.test(value), label + ' invalid');
}
// A deliberately restricted deterministic JSON profile: exact schema, strings,
// arrays and plain objects only. No arbitrary numbers, extensions or normalization.
export function canonical(value) {
  if (typeof value === 'string') {
    assert(value.isWellFormed(), 'invalid Unicode');
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  assert(value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype,
    'unsupported canonical value');
  return '{' + Object.keys(value).sort().map(k => canonical(k) + ':' + canonical(value[k])).join(',') + '}';
}
export function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}
export function keyId(publicKey) {
  const key = publicKey?.type === 'public' ? publicKey : createPublicKey(publicKey);
  assert(key.asymmetricKeyType === 'ed25519', 'only Ed25519 keys allowed');
  return sha256(key.export({ type: 'spki', format: 'der' }));
}
export function generateKeys() {
  const { publicKey, privateKey } = generateKeyPairSync('ed25519');
  return {
    publicKeyPem: publicKey.export({ type: 'spki', format: 'pem' }),
    privateKeyPem: privateKey.export({ type: 'pkcs8', format: 'pem' }),
    keyId: keyId(publicKey)
  };
}
export function validatePayload(payload) {
  object(payload, ['profile','registry','event','author','time','intent','value','keyId','nonce','evidenceDigests'], 'payload');
  assert(payload.profile === PROFILE, 'unsupported profile');
  identifier(payload.registry, 'registry');
  identifier(payload.author, 'author');
  text(payload.event, 'event'); text(payload.intent, 'intent'); text(payload.value, 'value');
  utc(payload.time); digest(payload.keyId, 'keyId');
  assert(typeof payload.nonce === 'string' && hex32.test(payload.nonce), 'nonce invalid');
  assert(Array.isArray(payload.evidenceDigests) && payload.evidenceDigests.length <= 100,
    'evidenceDigests invalid');
  for (const item of payload.evidenceDigests) digest(item, 'evidence digest');
  assert(new Set(payload.evidenceDigests).size === payload.evidenceDigests.length, 'duplicate evidence digest');
  return payload;
}
export function newPayload({registry,event,author,time,intent,value,evidenceDigests=[]}, publicKey, nonce=randomBytes(16).toString('hex')) {
  return validatePayload({profile:PROFILE,registry,event,author,time,intent,value,keyId:keyId(publicKey),nonce,evidenceDigests});
}
export function signFrame(payload, privateKey) {
  validatePayload(payload);
  assert(payload.keyId === keyId(createPublicKey(privateKey)), 'signing key does not match keyId');
  const bytes = Buffer.from(canonical(payload), 'utf8');
  return {
    payload,
    digest: sha256(bytes),
    signature: sign(null, bytes, privateKey).toString('hex')
  };
}
export function validatePacket(packet) {
  object(packet, ['payload','digest','signature'], 'packet');
  validatePayload(packet.payload);
  digest(packet.digest, 'packet digest');
  assert(typeof packet.signature === 'string' && /^[0-9a-f]{128}$/.test(packet.signature), 'signature encoding invalid');
  return packet;
}
// Trust configuration is installed out-of-band by a distinct registry operator.
// Self-asserted public keys in submitted packets never establish authorization.
export function validatePolicy(policy) {
  object(policy, ['registry','halt','keys'], 'policy');
  identifier(policy.registry, 'policy registry');
  assert(typeof policy.halt === 'boolean', 'policy halt invalid');
  assert(Array.isArray(policy.keys) && policy.keys.length <= 1000, 'policy keys invalid');
  const ids=new Set();
  for (const k of policy.keys) {
    object(k,['author','keyId','publicKeyPem','status','scopes'], 'trust key');
    identifier(k.author,'trust author'); digest(k.keyId,'trust keyId'); text(k.publicKeyPem, 'public key', 2048);
    assert(k.publicKeyPem.startsWith('-----BEGIN PUBLIC KEY-----') && keyId(k.publicKeyPem) === k.keyId, 'trust public key mismatch');
    assert(!ids.has(k.keyId), 'duplicate trusted key'); ids.add(k.keyId);
    assert(['active','revoked'].includes(k.status), 'key status invalid');
    assert(Array.isArray(k.scopes) && k.scopes.length <= 1 && k.scopes.every(s=>s==='REGISTER_FRAME'), 'scope invalid');
  }
  return policy;
}
export function inspectFrame(packet, policy) {
  validatePacket(packet); validatePolicy(policy);
  const payload = packet.payload;
  const bytes = Buffer.from(canonical(payload), 'utf8');
  const digestsMatch = sha256(bytes) === packet.digest;
  const key = policy.keys.find(k=>k.keyId === payload.keyId);
  const signatureValid = Boolean(key && verify(null, bytes, key.publicKeyPem, Buffer.from(packet.signature,'hex')));
  const authorBound = Boolean(key && key.author === payload.author);
  const registryMatches = payload.registry === policy.registry;
  const keyActive = key?.status === 'active';
  const scopeAllowed = Boolean(key?.scopes.includes('REGISTER_FRAME'));
  const eligible = digestsMatch && signatureValid && authorBound && registryMatches && keyActive && scopeAllowed && !policy.halt;
  return {
    structural:true, digestMatches:digestsMatch, signatureValid, authorBound, registryMatches,
    keyStatus:key?.status ?? 'unknown', scopeAllowed, halted:policy.halt, eligibleForRegistration:eligible,
    // Signing proves key possession, not actual human identity, witness presence or event truth.
    identityIndependentlyVerified:false, evidenceBytesVerified:false, independentlyWitnessed:false
  };
}
export function frameId(packet) {
  validatePacket(packet);
  return 'frm-' + packet.digest;
}
