import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { generateKeys, keyId, newPayload, signFrame, inspectFrame, sha256 } from './core.mjs';
import { openRegistry, registerFrame, resolveFrame, auditRegistry } from './registry.mjs';

const [verb,...args]=process.argv.slice(2);
const json = path=>JSON.parse(readFileSync(path,'utf8'));
const write = (path,data)=>writeFileSync(path,JSON.stringify(data,null,2)+'\n',{mode:0o600,flag:'wx'});
const show = data=>console.log(JSON.stringify(data,null,2));
function arity(n) { if(args.length!==n) throw new Error('invalid arguments; run node cli.mjs help'); }
function database(path, action) {
  const db=openRegistry(path);
  try { return action(db); } finally { db.close(); }
}
try {
  switch(verb) {
    case 'keygen': {
      arity(1); const dir=args[0]; mkdirSync(dir,{mode:0o700});
      const keys=generateKeys();
      writeFileSync(join(dir,'signer-private.pem'),keys.privateKeyPem,{mode:0o600,flag:'wx'});
      writeFileSync(join(dir,'signer-public.pem'),keys.publicKeyPem,{flag:'wx'});
      show({keyId:keys.keyId,message:'Private key created locally; never commit or share it.'}); break;
    }
    case 'digest': {arity(1); show({sha256:sha256(readFileSync(args[0]))});break;}
    case 'sign': {
      arity(4);const [draft,publicPath,privatePath,out]=args;
      const payload=newPayload(json(draft),readFileSync(publicPath,'utf8'));
      const packet=signFrame(payload,readFileSync(privatePath,'utf8'));
      write(out,packet); show({digest:packet.digest,packet:out});break;
    }
    case 'trust-entry': {
      arity(2);const [author,publicPath]=args;const publicKeyPem=readFileSync(publicPath,'utf8');
      show({author,keyId:keyId(publicKeyPem),publicKeyPem,status:'active',scopes:['REGISTER_FRAME']});
      break; // printed only: registry operator must establish identity and provision policy independently.
    }
    case 'verify': {
      arity(2); const result=inspectFrame(json(args[0]),json(args[1]));
      show(result); if(!result.digestMatches||!result.signatureValid||!result.authorBound||!result.registryMatches) process.exitCode=2;
      break;
    }
    case 'register': {
      arity(3); const [dbPath,policyPath,packetPath]=args;
      show(database(dbPath,db=>registerFrame(db,json(packetPath),()=>json(policyPath))));break;
    }
    case 'resolve': {
      arity(2); if(!existsSync(args[0])) throw new Error('registry does not exist');
      show(database(args[0],db=>resolveFrame(db,args[1])));break;
    }
    case 'audit': {
      arity(1); if(!existsSync(args[0])) throw new Error('registry does not exist');
      show(database(args[0],auditRegistry));break;
    }
    case 'help': case undefined:
      console.log('FRAME Core v0.1 — local pilot only\n'
        +'keygen <new-directory>\ndigest <evidence-file>\n'
        +'trust-entry <author-id> <public-key.pem>\n'
        +'sign <draft.json> <public-key.pem> <private-key.pem> <new-packet.json>\n'
        +'verify <packet.json> <operator-policy.json>\n'
        +'register <registry.sqlite> <operator-policy.json> <packet.json>\n'
        +'resolve <registry.sqlite> <frame-id>\naudit <registry.sqlite>');
      break;
    default: throw new Error('unknown command; run node cli.mjs help');
  }
} catch (error) { console.error('FRAME:', error.message); process.exitCode=1; }
