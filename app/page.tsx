"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase, supabaseReady } from "../supabase";

type Employee = { id: string; name: string; phone: string | null; active: boolean };
type Entry = {
  id: string; employee_id: string; entry_date: string; entry_type: "beedi_received" | "tobacco_issued" | "leaf_issued";
  quantity: number; note: string | null; employees?: { name: string } | null;
};

const today = () => new Date().toISOString().slice(0, 10);
const fmt = (n: number, digits = 2) => Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: digits });

export default function Home() {
  const [session, setSession] = useState<any>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [employeeSearch, setEmployeeSearch] = useState("");
  const [employeeListSearch, setEmployeeListSearch] = useState("");
  const [entries, setEntries] = useState<Entry[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [employeeId, setEmployeeId] = useState("");
  const [entryType, setEntryType] = useState<Entry["entry_type"]>("beedi_received");
  const [quantity, setQuantity] = useState("");
  const [entryDate, setEntryDate] = useState(today());
  const [note, setNote] = useState("");
  const [filterDate, setFilterDate] = useState(today());
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => listener.subscription.unsubscribe();
  }, []);

  async function loadData() {
    if (!supabase || !session) return;
    const [{ data: es, error: ee }, { data: ts, error: te }] = await Promise.all([
      supabase.from("employees").select("id,name,phone,active").eq("active", true).order("name"),
      supabase.from("entries").select("id,employee_id,entry_date,entry_type,quantity,note,employees(name)").order("entry_date", { ascending: false }).limit(1500)
    ]);
    if (ee || te) { setMessage(ee?.message || te?.message || "Could not load records"); return; }
    setEmployees((es || []) as Employee[]);
    setEntries((ts || []) as unknown as Entry[]);
    if (!employeeId && es?.length) setEmployeeId(es[0].id);
  }

  useEffect(() => { if (session) loadData(); }, [session]);

  async function authenticate(e: React.FormEvent) {
    e.preventDefault(); if (!supabase) return;
    setBusy(true); setMessage("");
    const result = authMode === "signup"
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (result.error) setMessage(result.error.message);
    else if (authMode === "signup" && !result.data.session) setMessage("Account created. Check your email to confirm, then log in.");
  }

  async function addEmployee(e: React.FormEvent) {
    e.preventDefault(); if (!supabase || !name.trim()) return;
    setBusy(true); setMessage("");
    const { error } = await supabase.from("employees").insert({ name: name.trim(), phone: phone.trim() || null });
    setBusy(false);
    if (error) setMessage(error.message);
    else { setName(""); setPhone(""); setMessage("Employee saved."); await loadData(); }
  }

  async function addEntry(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !employeeId || !quantity || Number(quantity) <= 0) { setMessage("Select employee and enter a quantity greater than zero."); return; }
    setBusy(true); setMessage("");
    const { error } = await supabase.from("entries").insert({
      employee_id: employeeId, entry_date: entryDate, entry_type: entryType,
      quantity: Number(quantity), note: note.trim() || null
    });
    setBusy(false);
    if (error) setMessage(error.message);
    else { setQuantity(""); setNote(""); setMessage("Daily entry saved."); await loadData(); }
  }

  const filtered = useMemo(() => entries.filter(x => x.entry_date === filterDate), [entries, filterDate]);
  const totals = useMemo(() => {
    const sum = (type: Entry["entry_type"], rows = entries) => rows.filter(x => x.entry_type === type).reduce((a, x) => a + Number(x.quantity), 0);
    return { beedi: sum("beedi_received"), tobacco: sum("tobacco_issued"), leaf: sum("leaf_issued"),
      dayBeedi: sum("beedi_received", filtered), dayTobacco: sum("tobacco_issued", filtered), dayLeaf: sum("leaf_issued", filtered) };
  }, [entries, filtered]);
  
  const dailyEmployeeReport = useMemo(() => {
    return employees.map(emp => {
      const rows = filtered.filter(x => x.employee_id === emp.id);

      return {
        id: emp.id,
        name: emp.name,
        beedi: rows
          .filter(x => x.entry_type === "beedi_received")
          .reduce((sum, x) => sum + Number(x.quantity), 0),
        tobacco: rows
          .filter(x => x.entry_type === "tobacco_issued")
          .reduce((sum, x) => sum + Number(x.quantity), 0),
        leaf: rows
          .filter(x => x.entry_type === "leaf_issued")
          .reduce((sum, x) => sum + Number(x.quantity), 0),
      };
    }).filter(x => x.beedi > 0 || x.tobacco > 0 || x.leaf > 0);
  }, [employees, filtered]);

  

  if (!supabaseReady) return <main className="setup"><div className="panel"><div className="logo">BC</div><h1>Beedi Company Management</h1><p className="muted">Supabase connection is not configured yet.</p><ol><li>Open the project folder.</li><li>Copy <code>.env.example</code> to <code>.env.local</code>.</li><li>Paste your Supabase Project URL and anon/publishable key.</li><li>Run <code>npm install</code> and <code>npm run dev</code>.</li></ol><p>Full setup steps are in README.md.</p></div></main>;

  if (!session) return <main className="setup"><form className="panel auth" onSubmit={authenticate}><div className="logo">BC</div><h1>Beedi Company Management</h1><p className="muted">Daily beedi collection and stock records</p><h2>{authMode === "login" ? "Login" : "Create account"}</h2><label>Email<input type="email" required value={email} onChange={e => setEmail(e.target.value)} /></label><label>Password<input type="password" minLength={6} required value={password} onChange={e => setPassword(e.target.value)} /></label><button disabled={busy}>{busy ? "Please wait..." : authMode === "login" ? "Login" : "Create account"}</button><button type="button" className="linkBtn" onClick={() => setAuthMode(authMode === "login" ? "signup" : "login")}>{authMode === "login" ? "New user? Create account" : "Already have an account? Login"}</button>{message && <p className="notice">{message}</p>}</form></main>;

  return <main className="app">
    <header className="top"><div><div className="eyebrow">COMPANY RECORDS</div><h1>Beedi Company Management</h1><p>రోజువారీ బీడీలు, తంబాకు, ఆకు లెక్కలు</p></div><button className="secondary" onClick={() => supabase?.auth.signOut()}>Logout</button></header>
    {message && <div className="notice">{message}<button className="dismiss" onClick={() => setMessage("")}>×</button></div>}
    <section className="cards">
      <div className="stat"><span>Today · Beedis collected</span><strong>{fmt(totals.dayBeedi, 0)}</strong><small>Numbers</small></div>
      <div className="stat"><span>Today · Tobacco issued</span><strong>{fmt(totals.dayTobacco)}</strong><small>KG</small></div>
      <div className="stat"><span>Today · Leaf issued</span><strong>{fmt(totals.dayLeaf)}</strong><small>KG</small></div>
    </section>
    <section className="grid">
      <form className="panel" onSubmit={addEmployee}><h2>＋ Add employee</h2><p className="muted">Create each worker only once.</p><label>Employee name<input value={name} onChange={e => setName(e.target.value)} placeholder="Enter employee name" required /></label><label>Phone (optional)<input value={phone} onChange={e => setPhone(e.target.value)} placeholder="Phone number" /></label><button disabled={busy}>Save employee</button></form>
      <form className="panel" onSubmit={addEntry}><h2>＋ Daily entry</h2><p className="muted">Record each item separately. No fixed ratio.</p><label>Search Employee
<input
  list="employee-options"
  value={employeeSearch}
  onChange={e => {
    const value = e.target.value;
    setEmployeeSearch(value);
    const match = employees.find(
      x => x.name.toLowerCase() === value.trim().toLowerCase()
    );
    setEmployeeId(match?.id || "");
  }}
  placeholder="Type employee name..."
  required
/>
<datalist id="employee-options">
  {employees.map(x => (
    <option key={x.id} value={x.name} />
  ))}
</datalist>
</label><label>Date<input type="date" value={entryDate} onChange={e => setEntryDate(e.target.value)} required /></label><label>Entry type<select value={entryType} onChange={e => setEntryType(e.target.value as Entry["entry_type"])}><option value="beedi_received">Beedis collected (numbers)</option><option value="tobacco_issued">Tobacco issued (KG)</option><option value="leaf_issued">Leaf issued (KG)</option></select></label><label>Quantity<input type="number" min="0.001" step="0.001" value={quantity} onChange={e => setQuantity(e.target.value)} placeholder={entryType === "beedi_received" ? "Number of beedis" : "Quantity in KG"} required /></label><label>Note (optional)<input value={note} onChange={e => setNote(e.target.value)} placeholder="Any note" /></label><button disabled={busy || employees.length === 0}>Save daily entry</button>{employees.length === 0 && <small className="hint">First add an employee.</small>}</form>
    </section>
    <section className="panel report"><div className="reportHead"><div><h2>Daily report</h2><p className="muted">View records for a selected date.</p></div><label className="dateFilter">Date<input type="date" value={filterDate} onChange={e => setFilterDate(e.target.value)} /></label></div>
      <div className="miniStats"><div><span>Beedis collected</span><b>{fmt(totals.dayBeedi, 0)}</b></div><div><span>Tobacco issued</span><b>{fmt(totals.dayTobacco)} KG</b></div><div><span>Leaf issued</span><b>{fmt(totals.dayLeaf)} KG</b></div></div>
      <div className="tableWrap">
<div className="tableWrap">
  <table>
    <thead>
      <tr>
        <th>Employee Name</th>
        <th>Beedi</th>
        <th>Thambaku (KG)</th>
        <th>Aaku (KG)</th>
      </tr>
    </thead>
    <tbody>
      {dailyEmployeeReport.map(x => (
        <tr key={x.id}>
          <td>{x.name}</td>
          <td>{fmt(x.beedi, 0)}</td>
          <td>{fmt(x.tobacco)}</td>
          <td>{fmt(x.leaf)}</td>
        </tr>
      ))}
      <tr>
        <th>Total</th>
        <th>{fmt(totals.dayBeedi, 0)}</th>
        <th>{fmt(totals.dayTobacco)}</th>
        <th>{fmt(totals.dayLeaf)}</th>
      </tr>
      {dailyEmployeeReport.length === 0 && (
        <tr>
          <td colSpan={4} className="empty">
            No entries for this date.
          </td>
        </tr>
      )}
    </tbody>
  </table>
</div>
    </section>
    <section className="panel history"><h2>Employee list</h2><div className="employeeList">{employees.map(x => <div key={x.id}><span>{x.name}</span><small>{x.phone || <section className="panel history">
  <h2>Employee list</h2>
  <input
    type="search"
    value={employeeListSearch}
    onChange={e => setEmployeeListSearch(e.target.value)}
    placeholder="Search employee name or phone..."
  />
  <div className="employeeList">
    {employees
      .filter(x =>
        `${x.name} ${x.phone || ""}`
          .toLowerCase()
          .includes(employeeListSearch.toLowerCase().trim())
      )
      .map(x => (
        <div key={x.id}>
          <span>{x.name}</span>
          <small>{x.phone || "No phone added"}</small>
        </div>
      ))}
    {employees.length === 0 && (
      <p className="empty">No employees added yet.</p>
    )}
    {employees.length > 0 &&
      !employees.some(x =>
        `${x.name} ${x.phone || ""}`
          .toLowerCase()
          .includes(employeeListSearch.toLowerCase().trim())
      ) && <p className="empty">No matching employees found.</p>}
  </div>
</section>
}
