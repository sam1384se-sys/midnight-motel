// node brand.mjs <work dir> <exe> <ico>: puts the game's name and picture on the program file
import fs from 'node:fs'; import { createRequire } from 'node:module'; import { pathToFileURL } from 'node:url';
const [w, exe, ico] = process.argv.slice(2), R = await import(pathToFileURL(createRequire(w + '/rs/x.js').resolve('resedit')).href);
const pe = R.NtExecutable.from(fs.readFileSync(exe), { ignoreCert: true }), res = R.NtExecutableResource.from(pe), old = R.Resource.IconGroupEntry.fromEntries(res.entries)[0];
R.Resource.IconGroupEntry.replaceIconsForResource(res.entries, old.id, old.lang, R.Data.IconFile.from(fs.readFileSync(ico)).icons.map(i => i.data));
const v = R.Resource.VersionInfo.fromEntries(res.entries)[0], l = v.getAllLanguagesForStringValues()[0]; v.setFileVersion(1, 1, 0, 0, l.lang); v.setProductVersion(1, 1, 0, 0, l.lang);
v.setStringValues(l, { ProductName: 'Midnight Motel', FileDescription: 'Midnight Motel', CompanyName: 'Saman Asekhi', LegalCopyright: 'Saman Asekhi', OriginalFilename: 'Midnight Motel.exe', InternalName: 'midnight-motel' }); v.outputToResourceEntries(res.entries);
res.outputResource(pe); fs.writeFileSync(exe, Buffer.from(pe.generate()));
