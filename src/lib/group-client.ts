export async function groupRequest<T>(path:string,body?:unknown):Promise<T> {
 const response=await fetch("/api/mathspace/"+path,{method:body===undefined?"GET":"POST",credentials:"same-origin",headers:body===undefined?{}:{"Content-Type":"application/json"},body:body===undefined?null:JSON.stringify(body)});
 const data=await response.json();
 if(!response.ok) throw new Error(data.error||"Nepavyko atlikti veiksmo.");
 return data as T;
}
