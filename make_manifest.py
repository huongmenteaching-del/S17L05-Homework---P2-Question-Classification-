from pathlib import Path
import json
r=Path(__file__).parent
cats=[
 ('WHO','Who — Person','WH'),('WHAT','What — Information / Thing','WH'),('WHERE','Where — Location','WH'),('WHEN','When — Time','WH'),('WHY','Why — Reason','WH'),('WHICH','Which — Choice','WH'),('WHOSE','Whose — Possession','WH'),('HOW','How — Manner / Method','WH'),
 ('HOW_MANY','How many — Quantity (countable)','WH'),('HOW_MUCH','How much — Price / Amount','WH'),('HOW_LONG','How long — Duration / Length','WH'),('HOW_OFTEN','How often — Frequency','WH'),('HOW_FAR','How far — Distance','WH'),('HOW_SOON','How soon — Time until','WH'),('WHAT_TIME','What time — Exact time','WH'),('WHAT_KIND','What kind/type — Category','WH'),('WHAT_FOR','What ... for — Purpose','WH'),
 ('YES_NO','Yes/No Question','Form'),('NEGATIVE','Negative Question','Form'),('TAG','Tag Question','Form'),('ALTERNATIVE','Alternative / Choice Question','Form'),('EMBEDDED','Embedded / Indirect Question','Form'),
 ('REQUEST','Request','Function'),('SUGGESTION','Suggestion','Function'),('OFFER','Offer','Function'),('INVITATION','Invitation','Function'),('PERMISSION','Asking for Permission','Function'),('OPINION','Asking for Opinions','Function'),('ADVICE','Asking for Advice','Function'),('STATEMENT','Statement','Function'),('COMMAND','Instruction / Command','Function')]
conf={
 'WHO':['WHOSE','WHAT','WHICH','WHERE','WHEN'], 'WHAT':['WHICH','WHO','WHAT_KIND','HOW','WHY'], 'WHERE':['WHEN','WHICH','WHO','HOW_FAR'], 'WHEN':['WHERE','WHAT_TIME','HOW_SOON','HOW_LONG'], 'WHY':['HOW','WHAT_FOR','WHEN','WHAT'], 'WHICH':['WHAT','WHO','WHERE','ALTERNATIVE'], 'WHOSE':['WHO','WHICH','WHAT'], 'HOW':['WHY','HOW_LONG','HOW_MUCH','WHAT'],
 'HOW_MANY':['HOW_MUCH','HOW_LONG','HOW_OFTEN'], 'HOW_MUCH':['HOW_MANY','HOW_LONG','WHAT'], 'HOW_LONG':['HOW_SOON','WHEN','HOW_FAR','HOW_OFTEN'], 'HOW_OFTEN':['HOW_LONG','WHEN','HOW_SOON'], 'HOW_FAR':['HOW_LONG','WHERE','HOW_SOON'], 'HOW_SOON':['WHEN','HOW_LONG','HOW_OFTEN'], 'WHAT_TIME':['WHEN','HOW_LONG','HOW_SOON'], 'WHAT_KIND':['WHAT','WHICH','HOW'], 'WHAT_FOR':['WHY','WHAT','HOW'],
 'YES_NO':['NEGATIVE','TAG','ALTERNATIVE'], 'NEGATIVE':['YES_NO','TAG','REQUEST'], 'TAG':['NEGATIVE','YES_NO','STATEMENT'], 'ALTERNATIVE':['WHICH','YES_NO','OFFER'], 'EMBEDDED':['REQUEST','YES_NO','WHAT'],
 'REQUEST':['OFFER','PERMISSION','SUGGESTION','COMMAND'], 'SUGGESTION':['OFFER','REQUEST','ADVICE'], 'OFFER':['INVITATION','REQUEST','SUGGESTION'], 'INVITATION':['OFFER','SUGGESTION','REQUEST'], 'PERMISSION':['REQUEST','OFFER','YES_NO'], 'OPINION':['ADVICE','WHAT','SUGGESTION'], 'ADVICE':['OPINION','SUGGESTION','YES_NO'], 'STATEMENT':['COMMAND','TAG','YES_NO'], 'COMMAND':['REQUEST','STATEMENT','SUGGESTION']}
manifest={'title':'TOEIC Part 2 — Listen • Identify • Respond','tests':[],'types':[{'id':c,'label':label,'group':group,'suggest':conf.get(c,[])} for c,label,group in cats]}
for t in range(1,6):
 manifest['tests'].append({'id':t,'questions':[{'number':n,'full':f'/audio/full/T{t:02d}-Q{n:02d}.mp3','questionOnly':f'/audio/questions/T{t:02d}-Q{n:02d}.mp3'} for n in range(7,32)]})
(r/'public/manifest.json').write_text(json.dumps(manifest,indent=2),encoding='utf-8')
