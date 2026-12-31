// Search aliases belong to the local catalog, not the visible page title.
function catalogTerms(value) {
 const query=value.normalize('NFC').toLowerCase().trim()
   .replace(/(?:추천|고르는\s*법|선택\s*방법)$/, '')
   .replace(/^헬스\s*(?:용품|장비)/,'')
   .replace(/헬스\s*(장\s*)?가방/g, (_,gym)=>gym?'헬스장가방':'헬스가방')
   .replace(/운동\s*가방/g,'운동가방')
   .replace(/폼\s*롤러/g,'폼롤러')
   .replace(/(더플백|브라질리아)\s*(xs|s|m)(?=\s|\d|$)/g,'$1 $2 ')
   .replace(/풀업\s*밴드/g,'풀업밴드')
   .replace(/턱걸이\s*보조\s*밴드/g,'턱걸이보조밴드')
   .replace(/헬스\s*스트랩/g,'헬스스트랩')
 return query.trim().split(/\s+/).filter(Boolean)
}
