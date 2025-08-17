import React, { useMemo, useState, useEffect, createContext, useContext } from "react";

/**
 * EventHub — Single‑file demo app (React + TailwindCSS classes)
 * - Navigation: Home, Create Event, RSVP, My Events, Auth
 * - Auth: very simple mock (localStorage) with roles: host | guest
 * - Features: create events, RSVP to events, manage your events, attendee list with status badges
 * - NOTE: This is a single-file demo suitable for prototyping. For a real project, split into files.
 */

/*********************** Utilities ************************/ 
const uid = () => Math.random().toString(36).slice(2, 9);
const formatDT = (iso) => new Date(iso).toLocaleString();

const classNames = (...xs) => xs.filter(Boolean).join(" ");

/*********************** Mock Auth ************************/ 
const AuthCtx = createContext(null);

function useAuth(){
  return useContext(AuthCtx);
}

function AuthProvider({ children }){
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem("eh_user");
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  });

  useEffect(() => {
    if (user) localStorage.setItem("eh_user", JSON.stringify(user));
    else localStorage.removeItem("eh_user");
  }, [user]);

  const value = useMemo(() => ({ user, login: setUser, logout: () => setUser(null) }), [user]);
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

/*********************** Mock DB ************************/ 
const DBCtx = createContext(null);
function useDB(){ return useContext(DBCtx); }

function DBProvider({ children }){
  const [events, setEvents] = useState(() => {
    try {
      const raw = localStorage.getItem("eh_events");
      if (raw) return JSON.parse(raw);
    } catch {}
    // seed
    const seed = [
      {
        id: uid(),
        title: "React Summit",
        description: "Talks, workshops, and networking for React devs.",
        category: "Tech",
        capacity: 80,
        date: new Date(Date.now() + 86400000).toISOString(),
        hostId: "seedHost",
        attendees: [
          { id: uid(), name: "Ava Patel", status: "confirmed" },
          { id: uid(), name: "Liam Kumar", status: "pending" },
        ],
        isPublic: true,
      },
      {
        id: uid(),
        title: "Community Clean‑Up",
        description: "Join us to make our neighbourhood shine!",
        category: "Community",
        capacity: 40,
        date: new Date(Date.now() + 3*86400000).toISOString(),
        hostId: "seedHost",
        attendees: [],
        isPublic: true,
      },
    ];
    return seed;
  });

  useEffect(() => {
    localStorage.setItem("eh_events", JSON.stringify(events));
  }, [events]);

  const createEvent = (e) => setEvents(prev => [{...e, id: uid(), attendees: e.attendees ?? []}, ...prev]);
  const updateEvent = (id, patch) => setEvents(prev => prev.map(e => e.id === id ? { ...e, ...patch } : e));
  const addRSVP = (eventId, person) => setEvents(prev => prev.map(e => {
    if (e.id !== eventId) return e;
    const exists = e.attendees.find(a => a.name.toLowerCase() === person.name.toLowerCase());
    if (exists) return e;
    return { ...e, attendees: [...e.attendees, { id: uid(), ...person }] };
  }));
  const setStatus = (eventId, attendeeId, status) => setEvents(prev => prev.map(e => {
    if (e.id !== eventId) return e;
    return { ...e, attendees: e.attendees.map(a => a.id === attendeeId ? { ...a, status } : a) };
  }));

  const value = { events, createEvent, updateEvent, addRSVP, setStatus };
  return <DBCtx.Provider value={value}>{children}</DBCtx.Provider>;
}

/*********************** UI Primitives ************************/ 
function Pill({children, kind="neutral"}){
  const palette = {
    neutral: "bg-gray-100 text-gray-700",
    primary: "bg-blue-100 text-blue-700",
    success: "bg-green-100 text-green-700",
    warn: "bg-yellow-100 text-yellow-700",
    danger: "bg-red-100 text-red-700",
    info: "bg-sky-100 text-sky-700",
  };
  return <span className={classNames("px-2 py-1 rounded-full text-xs font-medium", palette[kind])}>{children}</span>;
}

function Button({children, className, ...props}){
  return (
    <button
      className={classNames(
        "px-4 py-2 rounded-2xl shadow-sm border border-gray-200",
        "hover:shadow transition active:scale-[.99]",
        "disabled:opacity-50 disabled:cursor-not-allowed",
        className
      )}
      {...props}
    >{children}</button>
  );
}

function Input({label, hint, ...props}){
  return (
    <label className="block space-y-1">
      {label && <span className="text-sm text-gray-700">{label}</span>}
      <input {...props} className={classNames(
        "w-full px-3 py-2 rounded-xl border border-gray-300",
        "focus:outline-none focus:ring-2 focus:ring-blue-500"
      )} />
      {hint && <span className="text-xs text-gray-500">{hint}</span>}
    </label>
  );
}

function TextArea({label, ...props}){
  return (
    <label className="block space-y-1">
      {label && <span className="text-sm text-gray-700">{label}</span>}
      <textarea {...props} className={classNames(
        "w-full px-3 py-2 rounded-xl border border-gray-300",
        "focus:outline-none focus:ring-2 focus:ring-blue-500"
      )} />
    </label>
  );
}

function Card({children}){
  return <div className="rounded-2xl border border-gray-200 p-4 shadow-sm bg-white">{children}</div>;
}

function NavLink({active, onClick, children}){
  return (
    <button onClick={onClick}
      className={classNames(
        "px-3 py-2 rounded-xl text-sm",
        active ? "bg-gray-900 text-white" : "hover:bg-gray-100 text-gray-700"
      )}
    >{children}</button>
  );
}

/*********************** App Shell & Router ************************/ 
const Routes = {
  HOME: "home",
  CREATE: "create",
  RSVP: "rsvp",
  MINE: "mine",
  AUTH: "auth",
};

function AppShell(){
  const [route, setRoute] = useState(Routes.HOME);
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      <header className="sticky top-0 z-10 backdrop-blur bg-white/70 border-b">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-2xl bg-blue-600" />
            <h1 className="font-semibold">EventHub</h1>
          </div>
          <nav className="flex items-center gap-2">
            <NavLink active={route===Routes.HOME} onClick={()=>setRoute(Routes.HOME)}>Home</NavLink>
            <NavLink active={route===Routes.CREATE} onClick={()=>setRoute(Routes.CREATE)}>Create</NavLink>
            <NavLink active={route===Routes.RSVP} onClick={()=>setRoute(Routes.RSVP)}>RSVP</NavLink>
            <NavLink active={route===Routes.MINE} onClick={()=>setRoute(Routes.MINE)}>My Events</NavLink>
          </nav>
          <div className="flex items-center gap-2">
            {user ? (
              <>
                <Pill kind="info">{user.role.toUpperCase()}</Pill>
                <Pill kind="primary">{user.name}</Pill>
                <Button onClick={logout}>Log out</Button>
              </>
            ) : (
              <AuthOpenButton onOpen={()=>setRoute(Routes.AUTH)} />
            )}
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-6 space-y-6">
        {route === Routes.HOME && <Home goRSVP={()=>setRoute(Routes.RSVP)} />}
        {route === Routes.CREATE && <CreateEvent />}
        {route === Routes.RSVP && <RSVPPage />}
        {route === Routes.MINE && <MyEvents />}
        {route === Routes.AUTH && <AuthPage onDone={()=>setRoute(Routes.HOME)} />}
      </main>

      <footer className="max-w-5xl mx-auto px-4 pb-8 text-xs text-gray-500">Demo: localStorage only. No backend yet.</footer>
    </div>
  );
}

/*********************** Pages ************************/ 
function Home({ goRSVP }){
  const { events } = useDB();
  const upcoming = [...events].sort((a,b)=> new Date(a.date) - new Date(b.date));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Featured / Public Events</h2>
        <Button onClick={goRSVP}>Find an event</Button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {upcoming.map(e => <EventCard key={e.id} event={e} />)}
      </div>
    </div>
  );
}

function CreateEvent(){
  const { user } = useAuth();
  const { createEvent } = useDB();
  const [form, setForm] = useState({ title:"", description:"", date:"", category:"", capacity:50, isPublic:true });
  const canCreate = user && user.role === "host";

  const submit = (e) => {
    e.preventDefault();
    if (!canCreate) return;
    if (!form.title || !form.date) return alert("Title and Date/Time are required.");
    createEvent({ ...form, hostId: user.id });
    setForm({ title:"", description:"", date:"", category:"", capacity:50, isPublic:true });
    alert("Event created!");
  };

  return (
    <Card>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold">Create Event</h2>
        <Pill kind={canCreate?"success":"warn"}>{canCreate ? "Host mode" : "Login as host"}</Pill>
      </div>
      {!canCreate && <p className="text-sm text-gray-600 mb-4">You must be logged in as a <b>host</b> to create events. Use the Auth button in the top‑right.</p>}

      <form className="grid gap-3" onSubmit={submit}>
        <Input label="Title" value={form.title} onChange={e=>setForm(v=>({...v,title:e.target.value}))} placeholder="e.g., Dev Meetup" />
        <TextArea label="Description" rows={3} value={form.description} onChange={e=>setForm(v=>({...v,description:e.target.value}))} placeholder="What is this event about?" />
        <div className="grid sm:grid-cols-2 gap-3">
          <Input label="Date & Time" type="datetime-local" value={form.date} onChange={e=>setForm(v=>({...v,date:e.target.value}))} />
          <Input label="Category" value={form.category} onChange={e=>setForm(v=>({...v,category:e.target.value}))} placeholder="Tech, Music, Community…" />
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          <Input label="Capacity" type="number" min={1} value={form.capacity} onChange={e=>setForm(v=>({...v,capacity:Number(e.target.value||1)}))} />
          <label className="flex items-center gap-2 text-sm text-gray-700 mt-6">
            <input type="checkbox" checked={form.isPublic} onChange={e=>setForm(v=>({...v,isPublic:e.target.checked}))} /> Public event
          </label>
        </div>
        <div className="flex gap-2">
          <Button type="submit" className="bg-blue-600 text-white border-blue-600">Create</Button>
          <Button type="button" onClick={()=>setForm({ title:"", description:"", date:"", category:"", capacity:50, isPublic:true })}>Reset</Button>
        </div>
      </form>
    </Card>
  );
}

function RSVPPage(){
  const { events, addRSVP } = useDB();
  const [q, setQ] = useState("");
  const list = events.filter(e => e.isPublic && (e.title.toLowerCase().includes(q.toLowerCase()) || e.category.toLowerCase().includes(q.toLowerCase())));
  const [rsvpName, setRsvpName] = useState("");

  const onRSVP = (eventId) => {
    if (!rsvpName.trim()) return alert("Enter your name first");
    addRSVP(eventId, { name: rsvpName.trim(), status: "pending" });
    setRsvpName("");
    alert("RSVP submitted (pending)");
  };

  return (
    <div className="space-y-4">
      <Card>
        <div className="grid sm:grid-cols-3 gap-3 items-end">
          <Input label="Search events" placeholder="Title or category" value={q} onChange={e=>setQ(e.target.value)} />
          <Input label="Your name" placeholder="Full name" value={rsvpName} onChange={e=>setRsvpName(e.target.value)} />
          <div className="text-sm text-gray-600">Tip: RSVP adds you as <b>pending</b>. Hosts can confirm/decline.</div>
        </div>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2">
        {list.map(e => (
          <Card key={e.id}>
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-semibold">{e.title}</h3>
                <div className="text-sm text-gray-600">{e.category || "General"} · {formatDT(e.date)}</div>
              </div>
              <Pill kind="neutral">{e.attendees.length}/{e.capacity}</Pill>
            </div>
            <p className="mt-2 text-sm text-gray-700 line-clamp-3">{e.description}</p>
            <div className="mt-3 flex gap-2">
              <Button onClick={()=>onRSVP(e.id)} className="bg-gray-900 text-white border-gray-900">RSVP</Button>
            </div>
          </Card>
        ))}
        {list.length===0 && <p className="text-sm text-gray-600">No public events match your search.</p>}
      </div>
    </div>
  );
}

function MyEvents(){
  const { user } = useAuth();
  const { events, setStatus } = useDB();

  if (!user) return <Card><p className="text-sm text-gray-700">Please log in to view your events.</p></Card>;

  const mine = user.role === "host"
    ? events.filter(e => e.hostId === user.id)
    : events.filter(e => e.attendees.some(a => a.name === user.name));

  return (
    <div className="space-y-4">
      {mine.map(e => (
        <Card key={e.id}>
          <div className="flex items-start justify-between">
            <div>
              <h3 className="font-semibold">{e.title}</h3>
              <div className="text-sm text-gray-600">{e.category || "General"} · {formatDT(e.date)}</div>
            </div>
            <Pill kind="neutral">{e.attendees.length}/{e.capacity}</Pill>
          </div>

          <div className="mt-3">
            <h4 className="text-sm font-medium mb-2">Attendees</h4>
            <div className="flex flex-wrap gap-2">
              {e.attendees.length === 0 && <span className="text-sm text-gray-500">No attendees yet.</span>}
              {e.attendees.map(a => (
                <AttendeeBadge key={a.id} attendee={a} onChange={(status)=>setStatus(e.id, a.id, status)} canManage={user.role === "host"} />
              ))}
            </div>
          </div>
        </Card>
      ))}
      {mine.length===0 && <Card><p className="text-sm text-gray-600">You have no events yet.</p></Card>}
    </div>
  );
}

function AttendeeBadge({ attendee, canManage, onChange }){
  const map = {
    confirmed: { label: "Confirmed", kind: "success" },
    pending: { label: "Pending", kind: "warn" },
    declined: { label: "Declined", kind: "danger" },
  };
  const meta = map[attendee.status] || { label: "Unknown", kind: "neutral" };

  return (
    <div className="flex items-center gap-2 border border-gray-200 rounded-xl px-2 py-1">
      <span className="text-sm">{attendee.name}</span>
      <Pill kind={meta.kind}>{meta.label}</Pill>
      {canManage && (
        <div className="flex gap-1">
          <Button className="text-xs px-2 py-1" onClick={()=>onChange("confirmed")}>Confirm</Button>
          <Button className="text-xs px-2 py-1" onClick={()=>onChange("pending")}>Pending</Button>
          <Button className="text-xs px-2 py-1" onClick={()=>onChange("declined")}>Decline</Button>
        </div>
      )}
    </div>
  );
}

/*********************** Auth ************************/ 
function AuthOpenButton({ onOpen }){
  return <Button onClick={onOpen} className="bg-blue-600 text-white border-blue-600">Sign up / Log in</Button>;
}

function AuthPage({ onDone }){
  const { login } = useAuth();
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [role, setRole] = useState("guest");

  const submit = (e) => {
    e.preventDefault();
    const newUser = { id: uid(), name: name || "User", role };
    login(newUser); // mock JWT would go here
    onDone?.();
  };

  return (
    <Card>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold">{mode === "login" ? "Log in" : "Sign up"}</h2>
        <div className="flex gap-2 items-center">
          <span className="text-sm text-gray-600">Mode:</span>
          <Button onClick={()=>setMode(mode==="login"?"signup":"login")}>{mode === "login" ? "Switch to Sign up" : "Switch to Log in"}</Button>
        </div>
      </div>

      <form className="grid gap-3" onSubmit={submit}>
        <Input label="Name" placeholder="Your full name" value={name} onChange={e=>setName(e.target.value)} />
        <label className="text-sm text-gray-700">Role</label>
        <div className="flex gap-2">
          {(["guest","host"]).map(r => (
            <label key={r} className={classNames("px-3 py-2 rounded-xl border cursor-pointer", role===r?"bg-gray-900 text-white border-gray-900":"border-gray-300 hover:bg-gray-50")}> 
              <input type="radio" name="role" className="hidden" checked={role===r} onChange={()=>setRole(r)} />
              {r.toUpperCase()}
            </label>
          ))}
        </div>
        <Button type="submit" className="bg-blue-600 text-white border-blue-600">Continue</Button>
        <p className="text-xs text-gray-500">This demo stores auth state locally. Replace with real JWT/session later.</p>
      </form>
    </Card>
  );
}

/*********************** Components ************************/ 
function EventCard({ event }){
  return (
    <Card>
      <div className="flex items-start justify-between">
        <div>
          <h3 className="font-semibold">{event.title}</h3>
          <div className="text-sm text-gray-600">{event.category || "General"} · {formatDT(event.date)}</div>
        </div>
        <Pill kind="neutral">{event.attendees.length}/{event.capacity}</Pill>
      </div>
      <p className="mt-2 text-sm text-gray-700 line-clamp-3">{event.description}</p>
    </Card>
  );
}

/*********************** Exported App ************************/ 
export default function EventHubDemo(){
  return (
    <AuthProvider>
      <DBProvider>
        <AppShell />
      </DBProvider>
    </AuthProvider>
  );
}




