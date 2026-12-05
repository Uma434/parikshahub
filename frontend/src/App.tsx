import { useEffect, useState } from "react";
const API = "http://localhost:4000";
type Candidate = { id:string; name:string; email:string; status:string };
export default function App() {
  const [health,setHealth] = useState("Checking API...");
  const [candidates,setCandidates] = useState<Candidate[]>([]);
  const [name,setName] = useState("");
  const [email,setEmail] = useState("");
  const [dob,setDob] = useState("2001-03-02");
  const [districts,setDistricts] = useState("D1,D2,D3");
  const [message,setMessage] = useState("");
  async function refresh() {
    try {
      const h = await fetch(`${API}/health`).then(r=>r.json());
      setHealth(h.ok ? "API connected" : "API unavailable");
    } catch { setHealth("API unavailable"); }
  }
  useEffect(()=>{ void refresh(); },[]);
  async function createCandidate(e:React.FormEvent) {
    e.preventDefault(); setMessage("");
    try {
      const response = await fetch(`${API}/api/candidates`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
        name,email,dob,districtPreferences:districts.split(",").map(x=>x.trim()).filter(Boolean).slice(0,3),
        applicationTime:new Date().toISOString()
      })});
      const data = await response.json();
      if(!response.ok) throw new Error(data.error?.message || data.error || "Request failed");
      setMessage(`Candidate created: ${data.id}`);
      setName(""); setEmail("");
    } catch(err) { setMessage(err instanceof Error ? err.message : "Unable to create candidate"); }
  }
  return <main>
    <header><div className="brand">✦ ParikshaHub</div><span className="status">● {health}</span></header>
    <section className="hero"><p className="eyebrow">RECRUITMENT EXAM MANAGEMENT</p><h1>Examinations, managed with confidence.</h1><p>Candidate applications and reliable examination workflows in one place.</p></section>
    <section className="panel">
      <h2>Register candidate</h2>
      <form onSubmit={createCandidate}>
        <label>Full name<input required value={name} onChange={e=>setName(e.target.value)} placeholder="Candidate name"/></label>
        <label>Email<input required type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="candidate@example.com"/></label>
        <label>Date of birth<input required type="date" value={dob} onChange={e=>setDob(e.target.value)}/></label>
        <label>District preferences (three, comma separated)<input required value={districts} onChange={e=>setDistricts(e.target.value)} /></label>
        <button type="submit">Create application</button>
      </form>
      {message && <p className="message">{message}</p>}
    </section>
    <footer>ParikshaHub · Assessment MVP · Demo environment only</footer>
  </main>;
}
