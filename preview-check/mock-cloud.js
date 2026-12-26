export function safeLink(value) { try {const u=new URL(value);return ['http:','https:'].includes(u.protocol)?u.href:''} catch{return ''} }
export async function fetchJobs() {
 const now=new Date()
 return Array.from({length:4},(_,i)=>({id:String(i),company:['Northstar Studio','Bright Labs','Acme','Evergreen'][i],role:'Frontend Engineer',jobLink:'https://example.com/jobs/'+i,resumeId:'sample',resumeName:'Frontend_Resume.pdf',applyDate:new Date(now.getFullYear(),now.getMonth()-i,12,12).toISOString().slice(0,10),status:['Applied','Offer','Rejected','Applied'][i],tags:i===0?['Remote']:[],description:'',archived:false}))
}
export async function fetchResumeLibrary(){return []}
export async function putJob(){}
export async function deleteJob(){}
export async function removePdf(){}
export async function downloadPdf(){}
export async function uploadPdf(){}
export async function copyLibraryPdf(){}
export async function saveLibraryPdf(){}
export async function deleteLibraryPdf(){}
export function validatePdf(){}
