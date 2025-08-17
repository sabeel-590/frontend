import React, { useState } from "react";

export default function App() {
  const [user, setUser] = useState(null); // mock auth
  const [view, setView] = useState("home");
  const [events, setEvents] = useState([]);
  const [newEvent, setNewEvent] = useState({
    title: "",
    description: "",
    date: "",
    category: "",
    capacity: "",
  });
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [toast, setToast] = useState(null);

  // toast helper
  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  // mock signup/login
  const handleAuth = (username, role) => {
    setUser({ username, role }); // role = "host" or "guest"
    setView("home");
  };

  const handleCreateEvent = (e) => {
    e.preventDefault();
    setEvents([...events, { ...newEvent, id: Date.now(), attendees: [] }]);
    setNewEvent({ title: "", description: "", date: "", category: "", capacity: "" });
    setView("home");
  };

  const handleRSVP = (eventId) => {
    if (!user) return;
    setEvents(events.map(ev =>
      ev.id === eventId
        ? { ...ev, attendees: [...ev.attendees, { name: user.username, status: "pending" }] }
        : ev
    ));
    showToast("🎉 RSVP submitted!", "success");
    setView("home");
  };

  const updateStatus = (eventId, attendeeName, status) => {
    setEvents(events.map(ev =>
      ev.id === eventId
        ? {
            ...ev,
            attendees: ev.attendees.map(att =>
              att.name === attendeeName ? { ...att, status } : att
            ),
          }
        : ev
    ));
    showToast(status === "confirmed" ? "✅ Attendee confirmed!" : "❌ Attendee declined!", status === "confirmed" ? "success" : "error");
  };

  const Logout = () => {
    setUser(null);
    setView("home");
  };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-800 p-6">
      {/* Navbar */}
      <nav className="flex gap-6 mb-8 text-lg font-semibold">
        <button onClick={() => setView("home")}>🏠 Home</button>
        {user?.role === "host" && (
          <button onClick={() => setView("create")}>➕ Create Event</button>
        )}
        <button onClick={() => setView("myevents")}>📂 My Events</button>
        {!user && <button onClick={() => setView("login")}>🔑 Login</button>}
        {user && <button onClick={Logout}>🚪 Logout ({user.username})</button>}
      </nav>

      {/* Views */}
      {view === "home" && (
        <div>
          <h1 className="text-2xl font-bold mb-4">🎉 Featured Events</h1>
          {events.length === 0 ? (
            <p>No events yet.</p>
          ) : (
            <div className="grid gap-4">
              {events.map(ev => (
                <div key={ev.id} className="p-4 bg-white rounded-xl shadow">
                  <h2 className="text-xl font-semibold">{ev.title}</h2>
                  <p>{ev.description}</p>
                  <p className="text-sm text-gray-600">
                    📅 {ev.date} | 🏷 {ev.category} | 👥 Capacity: {ev.capacity}
                  </p>
                  {user?.role === "guest" && (
                    <button
                      onClick={() => handleRSVP(ev.id)}
                      className="mt-2 px-3 py-1 bg-blue-500 text-white rounded-lg"
                    >
                      RSVP
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {view === "create" && (
        <form
          onSubmit={handleCreateEvent}
          className="max-w-md bg-white p-6 rounded-xl shadow"
        >
          <h2 className="text-xl font-bold mb-4">➕ Create Event</h2>
          <input
            placeholder="Title"
            className="w-full p-2 border mb-2 rounded"
            value={newEvent.title}
            onChange={(e) => setNewEvent({ ...newEvent, title: e.target.value })}
            required
          />
          <textarea
            placeholder="Description"
            className="w-full p-2 border mb-2 rounded"
            value={newEvent.description}
            onChange={(e) => setNewEvent({ ...newEvent, description: e.target.value })}
            required
          />
          <input
            type="date"
            className="w-full p-2 border mb-2 rounded"
            value={newEvent.date}
            onChange={(e) => setNewEvent({ ...newEvent, date: e.target.value })}
            required
          />
          <input
            placeholder="Category"
            className="w-full p-2 border mb-2 rounded"
            value={newEvent.category}
            onChange={(e) => setNewEvent({ ...newEvent, category: e.target.value })}
          />
          <input
            placeholder="Capacity"
            className="w-full p-2 border mb-2 rounded"
            value={newEvent.capacity}
            onChange={(e) => setNewEvent({ ...newEvent, capacity: e.target.value })}
          />
          <button className="w-full bg-green-500 text-white py-2 rounded mt-2">
            Create
          </button>
        </form>
      )}

      {view === "myevents" && (
        <div>
          <h2 className="text-2xl font-bold mb-4">📂 My Events</h2>
          {events
            .filter(ev =>
              user?.role === "host"
                ? true
                : ev.attendees.some(a => a.name === user?.username)
            )
            .map(ev => (
              <div key={ev.id} className="p-4 bg-white rounded-xl shadow mb-4">
                <h3 className="text-lg font-semibold">{ev.title}</h3>
                <p>{ev.description}</p>
                {user?.role === "host" && (
                  <button
                    onClick={() => setSelectedEvent(ev)}
                    className="mt-2 px-3 py-1 bg-purple-500 text-white rounded-lg"
                  >
                    Manage Attendees
                  </button>
                )}
              </div>
            ))}
        </div>
      )}

      {selectedEvent && (
        <div className="mt-6 p-4 bg-white rounded-xl shadow">
          <h3 className="text-xl font-bold mb-2">👥 Attendees</h3>
          {selectedEvent.attendees.length === 0 ? (
            <p>No attendees yet.</p>
          ) : (
            <div className="space-y-2">
              {selectedEvent.attendees.map(att => (
                <div
                  key={att.name}
                  className="flex items-center justify-between p-2 border rounded"
                >
                  <span>{att.name}</span>
                  <span
                    className={`px-2 py-1 rounded text-sm ${
                      att.status === "confirmed"
                        ? "bg-green-200 text-green-800"
                        : att.status === "declined"
                        ? "bg-red-200 text-red-800"
                        : "bg-yellow-200 text-yellow-800"
                    }`}
                  >
                    {att.status}
                  </span>
                  {user?.role === "host" && (
                    <div className="flex gap-2">
                      <button
                        onClick={() => updateStatus(selectedEvent.id, att.name, "confirmed")}
                        className="px-2 py-1 bg-green-500 text-white rounded"
                      >
                        Confirm
                      </button>
                      <button
                        onClick={() => updateStatus(selectedEvent.id, att.name, "declined")}
                        className="px-2 py-1 bg-red-500 text-white rounded"
                      >
                        Decline
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
          <button
            onClick={() => setSelectedEvent(null)}
            className="mt-3 px-3 py-1 bg-gray-500 text-white rounded"
          >
            Close
          </button>
        </div>
      )}

      {view === "login" && (
        <div className="max-w-sm bg-white p-6 rounded-xl shadow">
          <h2 className="text-xl font-bold mb-4">Login / Signup</h2>
          <button
            onClick={() => handleAuth("HostUser", "host")}
            className="w-full bg-blue-500 text-white py-2 rounded mb-2"
          >
            Continue as Host
          </button>
          <button
            onClick={() => handleAuth("GuestUser", "guest")}
            className="w-full bg-green-500 text-white py-2 rounded"
          >
            Continue as Guest
          </button>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 px-4 py-2 rounded shadow text-white ${
            toast.type === "success" ? "bg-green-600" : "bg-red-600"
          }`}
        >
          {toast.msg}
        </div>
      )}
    </div>
  );
}


