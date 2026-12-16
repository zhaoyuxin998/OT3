// 合成数据仅用于查看原站布局、分面及逐年点亮，不代表任何真实药物。
const drugs = [{id:'a', name:'星澜单抗', en:'Aster · DEMO', phase:'演示药物'}, {id:'b', name:'望舒单抗', en:'Luna · DEMO', phase:'演示药物'}]
export default async function demoApi(path) {
  const {pathname,searchParams:q} = new URL(path, 'http://localhost')
  if (pathname.endsWith('/drugs')) return {rows:drugs.filter(d => (d.name+d.en).toLowerCase().includes((q.get('q')||'').toLowerCase()))}
  const drug = drugs.find(d => d.id === q.get('id')) || drugs[0]
  const groups = {}, totals = {}
  const add = (key,label,n,detail = () => ({})) => {
    const count = drug.id === 'a' ? n : Math.ceil(n * .55)
    totals[key] = count
    groups[key] = { label, rows: Array.from({length:count},(_,i) => ({n:`${label} ${i+1}`, ...detail(i)})) }
  }
  add('Target','靶点',2); add('Mechanism','作用机制',3); add('Indication','适应症',42)
  add('ClinicalTrial','临床试验',624,i=>({ph:['I','II','III','IV','观察性'][i%5],dt:String(2008+Math.floor(Math.sqrt(i/624)*18))}))
  add('DrugEvent','研发事件',105)
  for (const [key,label,n] of [['Approval','批准',63],['ReviewEvent','审评',32]]) add(key,label,n,i=>({j:['中国','美国','欧盟','日本'][i%4]}))
  add('RegulatoryApplication','注册申请',84,i=>({dt:String(2015+i%10)}))
  add('RegulatoryDesignation','特殊认定',13); add('DrugProduct','制剂',26,i=>({dt:String(2016+i%10)}))
  add('Reimbursement','医保',8); add('Deal','交易',22,i=>({dt:String(2012+i%13)}))
  add('PatentListing','专利',43,i=>({dt:String(2011+i%8),end:String(2027+i%6)})); add('Exclusivity','独占期',11)
  add('SafetySignal','安全信号',207,i=>({c:[24,340,1300][i%3]}))
  add('Hospital','试验中心',368,i=>({p:['北京','上海','浙江','广东','江苏','四川'][i%6]}))
  add('Doctor','研究者',842); add('Company','企业',52)
  return {...drug,groups,totals,second:{}}
}
