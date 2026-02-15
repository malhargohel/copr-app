import { useState, useEffect, useCallback, useMemo } from "react";
import { supabase } from "./supabaseClient";
import { Search, Plus, Calendar, Users, MessageSquare, ChevronRight, ChevronDown, ChevronLeft, MapPin, Clock, User, Phone, Mail, Building, Tag, Filter, X, Edit3, Trash2, Eye, Home, BarChart3, Settings, LogOut, Bell, FileText, Globe, Shield, Star, CheckCircle, AlertCircle, ArrowLeft, Save, Upload, Image as ImageIcon, Menu, ChevronUp, Loader } from "lucide-react";

// ============================================================
// CONSTANTS
// ============================================================

const GUEST_CATEGORIES = [
  { id: "community", label: "Community", color: "#E85D26" },
  { id: "political", label: "Political", color: "#2563EB" },
  { id: "religious", label: "CO - Religious", color: "#DC2626" },
  { id: "media", label: "Media", color: "#7C3AED" },
  { id: "business", label: "Business", color: "#059669" },
  { id: "academic", label: "Academic", color: "#D97706" },
  { id: "diplomatic", label: "Diplomatic", color: "#0891B2" },
];

const INTERACTION_TYPES = [
  "Mandir Visit", "Community Event", "Meeting", "Phone Call",
  "Festival Celebration", "Cultural Program", "Dinner/Lunch",
  "Parliament Visit", "Conference", "Workshop", "Satsang",
  "Health Seminar", "Youth Program", "Charity Event", "Other"
];

// ============================================================
// UTILITY FUNCTIONS
// ============================================================

const formatDate = (dateStr) => {
  if (!dateStr) return "";
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("en-AU", { year: "numeric", month: "long", day: "numeric" });
};

const formatDateShort = (dateStr) => {
  if (!dateStr) return "";
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("en-AU", { month: "short", day: "numeric", year: "numeric" });
};

const getRelativeTime = (dateStr) => {
  if (!dateStr) return "Never";
  const now = new Date();
  const d = new Date(dateStr + "T00:00:00");
  const diff = Math.floor((now - d) / (1000 * 60 * 60 * 24));
  if (diff === 0) return "Today";
  if (diff === 1) return "Yesterday";
  if (diff < 7) return `${diff} days ago`;
  if (diff < 30) return `${Math.floor(diff / 7)} weeks ago`;
  if (diff < 365) return `${Math.floor(diff / 30)} months ago`;
  return `${Math.floor(diff / 365)} years ago`;
};

const getCategoryStyle = (categoryId) => {
  const cat = GUEST_CATEGORIES.find(c => c.id === categoryId);
  return cat ? { backgroundColor: cat.color, color: "#fff" } : { backgroundColor: "#6B7280", color: "#fff" };
};

const getCategoryLabel = (categoryId) => {
  const cat = GUEST_CATEGORIES.find(c => c.id === categoryId);
  return cat ? cat.label : "Unknown";
};

// ============================================================
// REUSABLE COMPONENTS
// ============================================================

const Badge = ({ children, style = {} }) => (
  <span style={{ display: "inline-block", padding: "3px 10px", borderRadius: "20px", fontSize: "11px", fontWeight: 600, letterSpacing: "0.3px", ...style }}>
    {children}
  </span>
);

const StatCard = ({ icon: Icon, label, value, color, subtext }) => (
  <div style={{ background: "#fff", borderRadius: "16px", padding: "20px", boxShadow: "0 1px 3px rgba(0,0,0,0.06)", border: "1px solid #F0EDE8" }}>
    <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "12px" }}>
      <div style={{ width: "36px", height: "36px", borderRadius: "10px", background: `${color}15`, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Icon size={18} color={color} />
      </div>
      <span style={{ fontSize: "13px", color: "#8B8378", fontWeight: 500 }}>{label}</span>
    </div>
    <div style={{ fontSize: "28px", fontWeight: 700, color: "#2D2A26", letterSpacing: "-0.5px" }}>{value}</div>
    {subtext && <div style={{ fontSize: "12px", color: "#A39E96", marginTop: "4px" }}>{subtext}</div>}
  </div>
);

const EmptyState = ({ icon: Icon, title, description }) => (
  <div style={{ textAlign: "center", padding: "60px 20px", color: "#A39E96" }}>
    <div style={{ width: "64px", height: "64px", borderRadius: "20px", background: "#F5F2ED", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
      <Icon size={28} color="#C4BFB7" />
    </div>
    <div style={{ fontSize: "16px", fontWeight: 600, color: "#6B6560", marginBottom: "6px" }}>{title}</div>
    <div style={{ fontSize: "14px" }}>{description}</div>
  </div>
);

const SearchBar = ({ value, onChange, placeholder = "Search..." }) => (
  <div style={{ position: "relative" }}>
    <Search size={16} style={{ position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)", color: "#A39E96" }} />
    <input type="text" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
      style={{ width: "100%", padding: "11px 14px 11px 40px", borderRadius: "12px", border: "1px solid #E8E4DE", background: "#FAFAF8", fontSize: "14px", outline: "none", color: "#2D2A26", boxSizing: "border-box", fontFamily: "inherit" }} />
  </div>
);

const FilterChip = ({ label, active, onClick, color }) => (
  <button onClick={onClick}
    style={{ padding: "6px 14px", borderRadius: "20px", border: active ? "none" : "1px solid #E8E4DE", background: active ? (color || "#E85D26") : "#fff", color: active ? "#fff" : "#6B6560", fontSize: "12px", fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap", transition: "all 0.2s", fontFamily: "inherit" }}>
    {label}
  </button>
);

const FAB = ({ onClick }) => (
  <button onClick={onClick}
    style={{ position: "fixed", bottom: "90px", right: "24px", width: "56px", height: "56px", borderRadius: "16px", background: "linear-gradient(135deg, #E85D26, #D14E1B)", border: "none", color: "#fff", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 4px 20px rgba(232,93,38,0.4)", zIndex: 50 }}>
    <Plus size={24} />
  </button>
);

const LoadingSpinner = () => (
  <div style={{ display: "flex", justifyContent: "center", alignItems: "center", padding: "60px 20px" }}>
    <Loader size={32} color="#E85D26" style={{ animation: "spin 1s linear infinite" }} />
    <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
  </div>
);

// ============================================================
// AUTH COMPONENT
// ============================================================

function AuthScreen({ onAuth }) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async () => {
    setLoading(true);
    setError("");
    try {
      if (isLogin) {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        onAuth(data.user);
      } else {
        const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { name } } });
        if (error) throw error;
        // After signup, we need to create the volunteer record
        // The user will need to be assigned a centre by an admin
        onAuth(data.user);
      }
    } catch (err) {
      setError(err.message);
    }
    setLoading(false);
  };

  return (
    <div style={{ minHeight: "100vh", background: "linear-gradient(180deg, #E85D26 0%, #C94A15 40%, #FAFAF8 40%)", display: "flex", flexDirection: "column", alignItems: "center", fontFamily: "'SF Pro Display', -apple-system, BlinkMacSystemFont, sans-serif" }}>
      <div style={{ padding: "60px 20px 40px", textAlign: "center", color: "#fff" }}>
        <div style={{ fontSize: "14px", opacity: 0.8, marginBottom: "8px", letterSpacing: "2px", textTransform: "uppercase" }}>BAPS Swaminarayan Sanstha</div>
        <h1 style={{ fontSize: "28px", fontWeight: 700, margin: "0 0 4px" }}>COPR Interactions</h1>
        <p style={{ fontSize: "14px", opacity: 0.75, margin: 0 }}>Community Outreach & Public Relations</p>
      </div>
      <div style={{ width: "100%", maxWidth: "380px", padding: "0 20px", boxSizing: "border-box" }}>
        <div style={{ background: "#fff", borderRadius: "20px", padding: "28px 24px", boxShadow: "0 4px 24px rgba(0,0,0,0.08)" }}>
          <h2 style={{ fontSize: "20px", fontWeight: 700, color: "#2D2A26", margin: "0 0 20px", textAlign: "center" }}>
            {isLogin ? "Welcome Back" : "Create Account"}
          </h2>
          {error && (
            <div style={{ padding: "10px 14px", borderRadius: "10px", background: "#FEF2F2", color: "#DC2626", fontSize: "13px", marginBottom: "16px", display: "flex", alignItems: "center", gap: "8px" }}>
              <AlertCircle size={16} /> {error}
            </div>
          )}
          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            {!isLogin && (
              <div>
                <label style={{ fontSize: "13px", fontWeight: 600, color: "#6B6560", display: "block", marginBottom: "6px" }}>Full Name</label>
                <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="Your full name"
                  style={{ width: "100%", padding: "12px 14px", borderRadius: "12px", border: "1px solid #E8E4DE", fontSize: "14px", outline: "none", fontFamily: "inherit", boxSizing: "border-box" }} />
              </div>
            )}
            <div>
              <label style={{ fontSize: "13px", fontWeight: 600, color: "#6B6560", display: "block", marginBottom: "6px" }}>Email</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com"
                style={{ width: "100%", padding: "12px 14px", borderRadius: "12px", border: "1px solid #E8E4DE", fontSize: "14px", outline: "none", fontFamily: "inherit", boxSizing: "border-box" }} />
            </div>
            <div>
              <label style={{ fontSize: "13px", fontWeight: 600, color: "#6B6560", display: "block", marginBottom: "6px" }}>Password</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Min 6 characters"
                style={{ width: "100%", padding: "12px 14px", borderRadius: "12px", border: "1px solid #E8E4DE", fontSize: "14px", outline: "none", fontFamily: "inherit", boxSizing: "border-box" }} />
            </div>
            <button onClick={handleSubmit} disabled={loading || !email || !password}
              style={{ padding: "14px", borderRadius: "14px", border: "none", fontSize: "15px", fontWeight: 600, background: !loading && email && password ? "linear-gradient(135deg, #E85D26, #D14E1B)" : "#E8E4DE", color: !loading && email && password ? "#fff" : "#A39E96", cursor: !loading && email && password ? "pointer" : "default", fontFamily: "inherit" }}>
              {loading ? "Please wait..." : (isLogin ? "Sign In" : "Create Account")}
            </button>
          </div>
          <div style={{ textAlign: "center", marginTop: "18px" }}>
            <button onClick={() => { setIsLogin(!isLogin); setError(""); }}
              style={{ background: "none", border: "none", color: "#E85D26", fontSize: "14px", fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
              {isLogin ? "Don't have an account? Sign Up" : "Already have an account? Sign In"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// VOLUNTEER SETUP (for new users who don't have a volunteer record)
// ============================================================

function VolunteerSetup({ user, centres, onComplete }) {
  const [name, setName] = useState(user.user_metadata?.name || "");
  const [phone, setPhone] = useState("");
  const [centreId, setCentreId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async () => {
    if (!name || !centreId) return;
    setLoading(true);
    setError("");
    try {
      const { error } = await supabase.from("volunteers").insert({
        id: user.id,
        name,
        email: user.email,
        phone,
        centre_id: centreId,
        role: "volunteer",
        active: true
      });
      if (error) throw error;
      onComplete();
    } catch (err) {
      setError(err.message);
    }
    setLoading(false);
  };

  return (
    <div style={{ minHeight: "100vh", background: "#FAFAF8", fontFamily: "'SF Pro Display', -apple-system, BlinkMacSystemFont, sans-serif", padding: "20px" }}>
      <div style={{ maxWidth: "430px", margin: "0 auto" }}>
        <div style={{ padding: "40px 0 20px", textAlign: "center" }}>
          <div style={{ fontSize: "14px", color: "#E85D26", fontWeight: 600, marginBottom: "8px" }}>Welcome to COPR</div>
          <h1 style={{ fontSize: "24px", fontWeight: 700, color: "#2D2A26", margin: "0 0 8px" }}>Complete Your Profile</h1>
          <p style={{ fontSize: "14px", color: "#6B6560", margin: 0 }}>Tell us about yourself to get started</p>
        </div>
        {error && (
          <div style={{ padding: "10px 14px", borderRadius: "10px", background: "#FEF2F2", color: "#DC2626", fontSize: "13px", marginBottom: "16px" }}>
            {error}
          </div>
        )}
        <div style={{ background: "#fff", borderRadius: "20px", padding: "24px", border: "1px solid #F0EDE8" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div>
              <label style={{ fontSize: "13px", fontWeight: 600, color: "#6B6560", display: "block", marginBottom: "6px" }}>Full Name *</label>
              <input type="text" value={name} onChange={e => setName(e.target.value)}
                style={{ width: "100%", padding: "12px 14px", borderRadius: "12px", border: "1px solid #E8E4DE", fontSize: "14px", outline: "none", fontFamily: "inherit", boxSizing: "border-box" }} />
            </div>
            <div>
              <label style={{ fontSize: "13px", fontWeight: 600, color: "#6B6560", display: "block", marginBottom: "6px" }}>Phone</label>
              <input type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="+61 4XX XXX XXX"
                style={{ width: "100%", padding: "12px 14px", borderRadius: "12px", border: "1px solid #E8E4DE", fontSize: "14px", outline: "none", fontFamily: "inherit", boxSizing: "border-box" }} />
            </div>
            <div>
              <label style={{ fontSize: "13px", fontWeight: 600, color: "#6B6560", display: "block", marginBottom: "6px" }}>Your Centre *</label>
              <select value={centreId} onChange={e => setCentreId(e.target.value)}
                style={{ width: "100%", padding: "12px 14px", borderRadius: "12px", border: "1px solid #E8E4DE", fontSize: "14px", outline: "none", fontFamily: "inherit", boxSizing: "border-box" }}>
                <option value="">Select your centre...</option>
                {centres.map(c => <option key={c.id} value={c.id}>{c.name} ({c.region})</option>)}
              </select>
            </div>
            <button onClick={handleSubmit} disabled={loading || !name || !centreId}
              style={{ padding: "14px", borderRadius: "14px", border: "none", fontSize: "15px", fontWeight: 600, background: name && centreId ? "linear-gradient(135deg, #E85D26, #D14E1B)" : "#E8E4DE", color: name && centreId ? "#fff" : "#A39E96", cursor: name && centreId ? "pointer" : "default", fontFamily: "inherit", marginTop: "4px" }}>
              {loading ? "Setting up..." : "Complete Setup"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// MAIN APP
// ============================================================

export default function App() {
  // Auth state
  const [user, setUser] = useState(null);
  const [volunteer, setVolunteer] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);

  // Data
  const [centres, setCentres] = useState([]);
  const [interactions, setInteractions] = useState([]);
  const [guests, setGuests] = useState([]);
  const [events, setEvents] = useState([]);
  const [volunteers, setVolunteers] = useState([]);
  const [interactionGuests, setInteractionGuests] = useState([]);
  const [loading, setLoading] = useState(true);

  // Navigation
  const [activeTab, setActiveTab] = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // View states
  const [selectedInteraction, setSelectedInteraction] = useState(null);
  const [selectedGuest, setSelectedGuest] = useState(null);
  const [showCreateInteraction, setShowCreateInteraction] = useState(false);
  const [showCreateGuest, setShowCreateGuest] = useState(false);
  const [showCreateEvent, setShowCreateEvent] = useState(false);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [centreFilter, setCentreFilter] = useState("all");

  // ============================================================
  // AUTH — Check session on load
  // ============================================================
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user || null);
      setAuthLoading(false);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user || null);
    });
    return () => subscription.unsubscribe();
  }, []);

  // ============================================================
  // LOAD DATA — once user is authenticated
  // ============================================================
  const loadData = useCallback(async () => {
    if (!user) return;
    setLoading(true);

    // Load centres first (always accessible)
    const { data: centresData } = await supabase.from("centres").select("*").order("name");
    setCentres(centresData || []);

    // Check if user has a volunteer profile
    const { data: volData } = await supabase.from("volunteers").select("*").eq("id", user.id).single();
    if (!volData) {
      setNeedsSetup(true);
      setLoading(false);
      return;
    }
    setVolunteer(volData);
    setNeedsSetup(false);

    // Load all accessible data (RLS handles filtering)
    const [
      { data: interactionsData },
      { data: guestsData },
      { data: eventsData },
      { data: volunteersData },
      { data: igData }
    ] = await Promise.all([
      supabase.from("interactions").select("*").order("date", { ascending: false }),
      supabase.from("guests").select("*").order("name"),
      supabase.from("events").select("*").order("date"),
      supabase.from("volunteers").select("*").order("name"),
      supabase.from("interaction_guests").select("*"),
    ]);

    setInteractions(interactionsData || []);
    setGuests(guestsData || []);
    setEvents(eventsData || []);
    setVolunteers(volunteersData || []);
    setInteractionGuests(igData || []);
    setLoading(false);
  }, [user]);

  useEffect(() => { loadData(); }, [loadData]);

  // ============================================================
  // CRUD OPERATIONS
  // ============================================================
  const createInteraction = async ({ name, date, type, details, guestIds, centreId }) => {
    const { data, error } = await supabase.from("interactions").insert({
      name, date, type, details,
      centre_id: centreId || volunteer.centre_id,
      volunteer_id: user.id,
      photos: 0
    }).select().single();

    if (error) { alert("Error: " + error.message); return; }

    // Insert guest links
    if (guestIds.length > 0) {
      await supabase.from("interaction_guests").insert(
        guestIds.map(gid => ({ interaction_id: data.id, guest_id: gid }))
      );
    }

    await loadData();
    setShowCreateInteraction(false);
  };

  const createGuest = async (guestData) => {
    const { error } = await supabase.from("guests").insert({
      ...guestData,
      centre_id: guestData.centre_id || volunteer.centre_id
    });
    if (error) { alert("Error: " + error.message); return; }
    await loadData();
    setShowCreateGuest(false);
  };

  const createEvent = async (eventData) => {
    const { error } = await supabase.from("events").insert({
      ...eventData,
      centre_id: eventData.centre_id || volunteer.centre_id
    });
    if (error) { alert("Error: " + error.message); return; }
    await loadData();
    setShowCreateEvent(false);
  };

  const toggleGuestStar = async (guest) => {
    await supabase.from("guests").update({ starred: !guest.starred }).eq("id", guest.id);
    setGuests(prev => prev.map(g => g.id === guest.id ? { ...g, starred: !g.starred } : g));
    if (selectedGuest?.id === guest.id) setSelectedGuest({ ...guest, starred: !guest.starred });
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setVolunteer(null);
  };

  // ============================================================
  // DERIVED DATA
  // ============================================================
  const isAdmin = volunteer?.role === "admin";

  const getInteractionGuests = useCallback((interactionId) => {
    const guestIds = interactionGuests.filter(ig => ig.interaction_id === interactionId).map(ig => ig.guest_id);
    return guests.filter(g => guestIds.includes(g.id));
  }, [interactionGuests, guests]);

  const getGuestTimeline = useCallback((guestId) => {
    const interactionIds = interactionGuests.filter(ig => ig.guest_id === guestId).map(ig => ig.interaction_id);
    return interactions.filter(i => interactionIds.includes(i.id)).sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [interactionGuests, interactions]);

  const getGuestVolunteers = useCallback((guestId) => {
    const interactionIds = interactionGuests.filter(ig => ig.guest_id === guestId).map(ig => ig.interaction_id);
    const volIds = new Set(interactions.filter(i => interactionIds.includes(i.id)).map(i => i.volunteer_id));
    return volunteers.filter(v => volIds.has(v.id));
  }, [interactionGuests, interactions, volunteers]);

  const getGuestLastInteraction = useCallback((guestId) => {
    const timeline = getGuestTimeline(guestId);
    return timeline.length > 0 ? timeline[0].date : null;
  }, [getGuestTimeline]);

  // Filtered data
  const filteredGuests = useMemo(() => {
    return guests.filter(g => {
      const centreMatch = centreFilter === "all" || g.centre_id === centreFilter;
      const catMatch = categoryFilter === "all" || g.category === categoryFilter;
      const searchMatch = !searchQuery || g.name.toLowerCase().includes(searchQuery.toLowerCase()) || g.organization?.toLowerCase().includes(searchQuery.toLowerCase());
      return centreMatch && catMatch && searchMatch;
    });
  }, [guests, centreFilter, categoryFilter, searchQuery]);

  const filteredInteractions = useMemo(() => {
    return interactions.filter(i => {
      const centreMatch = centreFilter === "all" || i.centre_id === centreFilter;
      const typeMatch = typeFilter === "all" || i.type === typeFilter;
      const searchMatch = !searchQuery || i.name.toLowerCase().includes(searchQuery.toLowerCase());
      return centreMatch && typeMatch && searchMatch;
    });
  }, [interactions, centreFilter, typeFilter, searchQuery]);

  const filteredEvents = useMemo(() => {
    return events.filter(e => {
      const centreMatch = centreFilter === "all" || e.centre_id === centreFilter;
      const searchMatch = !searchQuery || e.name.toLowerCase().includes(searchQuery.toLowerCase());
      return centreMatch && searchMatch;
    });
  }, [events, centreFilter, searchQuery]);

  const getCentreName = (centreId) => centres.find(c => c.id === centreId)?.name || "Unknown";

  const resetFilters = () => { setSearchQuery(""); setCategoryFilter("all"); setTypeFilter("all"); setCentreFilter("all"); };
  const resetViews = () => { setSelectedInteraction(null); setSelectedGuest(null); setShowCreateInteraction(false); setShowCreateGuest(false); setShowCreateEvent(false); };

  // ============================================================
  // AUTH SCREENS
  // ============================================================
  if (authLoading) return <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#FAFAF8" }}><LoadingSpinner /></div>;
  if (!user) return <AuthScreen onAuth={(u) => setUser(u)} />;
  if (needsSetup) return <VolunteerSetup user={user} centres={centres} onComplete={loadData} />;
  if (loading || !volunteer) return <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#FAFAF8" }}><LoadingSpinner /></div>;

  // ============================================================
  // DASHBOARD
  // ============================================================
  const renderDashboard = () => {
    const now = new Date();
    const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const monthInteractions = interactions.filter(i => i.date.startsWith(thisMonth)).length;
    const upcomingCount = events.filter(e => new Date(e.date) >= now).length;
    const starredCount = guests.filter(g => g.starred).length;
    const recentInteractions = filteredInteractions.slice(0, 5);
    const upcomingEvents = filteredEvents.filter(e => new Date(e.date) >= now).slice(0, 3);

    return (
      <div>
        <div style={{ padding: "24px 20px 16px", background: "linear-gradient(135deg, #E85D26, #C94A15)", color: "#fff" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}>
            <button onClick={() => setSidebarOpen(true)} style={{ background: "none", border: "none", color: "#fff", cursor: "pointer", padding: "4px" }}><Menu size={22} /></button>
            <Bell size={20} style={{ opacity: 0.85 }} />
          </div>
          <div style={{ fontSize: "13px", opacity: 0.8, marginBottom: "4px" }}>Jai Swaminarayan 🙏</div>
          <div style={{ fontSize: "22px", fontWeight: 700, marginBottom: "4px" }}>{volunteer.name}</div>
          <div style={{ fontSize: "13px", opacity: 0.75 }}>{getCentreName(volunteer.centre_id)} • {volunteer.role}</div>
        </div>
        <div style={{ padding: "20px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
          <StatCard icon={MessageSquare} label="This Month" value={monthInteractions} color="#E85D26" subtext="interactions" />
          <StatCard icon={Users} label="Total Guests" value={guests.length} color="#2563EB" subtext="accessible" />
          <StatCard icon={Calendar} label="Upcoming" value={upcomingCount} color="#059669" subtext="events" />
          <StatCard icon={Star} label="Key Guests" value={starredCount} color="#D97706" subtext="starred" />
        </div>
        <div style={{ padding: "0 20px 12px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
            <h3 style={{ fontSize: "16px", fontWeight: 700, color: "#2D2A26", margin: 0 }}>Recent Interactions</h3>
            <button onClick={() => { resetFilters(); setActiveTab("interactions"); }} style={{ fontSize: "13px", color: "#E85D26", background: "none", border: "none", cursor: "pointer", fontWeight: 600, fontFamily: "inherit" }}>View All →</button>
          </div>
          {recentInteractions.map(interaction => {
            const iGuests = getInteractionGuests(interaction.id);
            return (
              <div key={interaction.id} onClick={() => setSelectedInteraction(interaction)}
                style={{ background: "#fff", borderRadius: "14px", padding: "14px 16px", boxShadow: "0 1px 3px rgba(0,0,0,0.05)", border: "1px solid #F0EDE8", cursor: "pointer", marginBottom: "8px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: "14px", fontWeight: 600, color: "#2D2A26", marginBottom: "4px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{interaction.name}</div>
                    <div style={{ fontSize: "12px", color: "#A39E96" }}>{formatDateShort(interaction.date)} • {iGuests.length} guest{iGuests.length !== 1 ? "s" : ""}</div>
                  </div>
                  <Badge style={{ ...getCategoryStyle(iGuests[0]?.category || "community"), fontSize: "10px" }}>{interaction.type}</Badge>
                </div>
              </div>
            );
          })}
        </div>
        <div style={{ padding: "0 20px 100px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
            <h3 style={{ fontSize: "16px", fontWeight: 700, color: "#2D2A26", margin: 0 }}>Upcoming Events</h3>
            <button onClick={() => { resetFilters(); setActiveTab("calendar"); }} style={{ fontSize: "13px", color: "#E85D26", background: "none", border: "none", cursor: "pointer", fontWeight: 600, fontFamily: "inherit" }}>View All →</button>
          </div>
          {upcomingEvents.length === 0 ? <div style={{ padding: "20px", textAlign: "center", color: "#A39E96", fontSize: "14px" }}>No upcoming events</div> :
            upcomingEvents.map(event => (
              <div key={event.id} style={{ background: "#fff", borderRadius: "14px", padding: "14px 16px", boxShadow: "0 1px 3px rgba(0,0,0,0.05)", border: "1px solid #F0EDE8", marginBottom: "8px" }}>
                <div style={{ display: "flex", gap: "14px", alignItems: "center" }}>
                  <div style={{ width: "48px", height: "48px", borderRadius: "12px", background: "#FFF3EE", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <div style={{ fontSize: "16px", fontWeight: 700, color: "#E85D26" }}>{new Date(event.date + "T00:00:00").getDate()}</div>
                    <div style={{ fontSize: "10px", color: "#E85D26", textTransform: "uppercase", fontWeight: 600 }}>{new Date(event.date + "T00:00:00").toLocaleDateString("en-AU", { month: "short" })}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: "14px", fontWeight: 600, color: "#2D2A26", marginBottom: "3px" }}>{event.name}</div>
                    <div style={{ fontSize: "12px", color: "#A39E96", display: "flex", alignItems: "center", gap: "4px" }}><MapPin size={11} /> {event.location}</div>
                  </div>
                </div>
              </div>
            ))}
        </div>
      </div>
    );
  };

  // ============================================================
  // INTERACTIONS LIST
  // ============================================================
  const renderInteractions = () => (
    <div>
      <div style={{ padding: "24px 20px 16px", background: "linear-gradient(135deg, #E85D26, #C94A15)", color: "#fff" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <button onClick={() => setSidebarOpen(true)} style={{ background: "none", border: "none", color: "#fff", cursor: "pointer" }}><Menu size={22} /></button>
          <h1 style={{ fontSize: "18px", fontWeight: 700, margin: 0 }}>Interactions</h1>
          <div style={{ width: 22 }} />
        </div>
      </div>
      <div style={{ padding: "16px 20px" }}>
        <SearchBar value={searchQuery} onChange={setSearchQuery} placeholder="Search interactions..." />
        <div style={{ display: "flex", gap: "8px", overflowX: "auto", padding: "12px 0", scrollbarWidth: "none" }}>
          <FilterChip label="All" active={typeFilter === "all"} onClick={() => setTypeFilter("all")} />
          {["Mandir Visit", "Community Event", "Meeting", "Festival Celebration"].map(t => (
            <FilterChip key={t} label={t} active={typeFilter === t} onClick={() => setTypeFilter(typeFilter === t ? "all" : t)} />
          ))}
        </div>
        {isAdmin && (
          <div style={{ display: "flex", gap: "8px", overflowX: "auto", paddingBottom: "8px", scrollbarWidth: "none" }}>
            <FilterChip label="All Centres" active={centreFilter === "all"} onClick={() => setCentreFilter("all")} color="#2563EB" />
            {centres.map(c => <FilterChip key={c.id} label={c.name} active={centreFilter === c.id} onClick={() => setCentreFilter(centreFilter === c.id ? "all" : c.id)} color="#2563EB" />)}
          </div>
        )}
      </div>
      <div style={{ padding: "0 20px 100px" }}>
        {filteredInteractions.length === 0 ? <EmptyState icon={MessageSquare} title="No interactions found" description="Try adjusting your filters or create a new one" /> :
          filteredInteractions.map(interaction => {
            const iGuests = getInteractionGuests(interaction.id);
            return (
              <div key={interaction.id} onClick={() => setSelectedInteraction(interaction)}
                style={{ background: "#fff", borderRadius: "16px", padding: "16px", boxShadow: "0 1px 4px rgba(0,0,0,0.06)", border: "1px solid #F0EDE8", cursor: "pointer", marginBottom: "10px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                  <div style={{ fontSize: "15px", fontWeight: 600, color: "#2D2A26", flex: 1, marginRight: "8px" }}>{interaction.name}</div>
                  <Badge style={getCategoryStyle(iGuests[0]?.category)}>{interaction.type}</Badge>
                </div>
                <div style={{ fontSize: "13px", color: "#6B6560", marginBottom: "8px", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{interaction.details}</div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div style={{ fontSize: "12px", color: "#A39E96", display: "flex", alignItems: "center", gap: "4px" }}><Clock size={12} /> {formatDateShort(interaction.date)}</div>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <span style={{ fontSize: "12px", color: "#A39E96", display: "flex", alignItems: "center", gap: "3px" }}><Users size={12} /> {iGuests.length}</span>
                    <Badge style={{ background: "#F0EDE8", color: "#6B6560", fontSize: "10px" }}>{getCentreName(interaction.centre_id)}</Badge>
                  </div>
                </div>
              </div>
            );
          })}
      </div>
      <FAB onClick={() => setShowCreateInteraction(true)} />
    </div>
  );

  // ============================================================
  // INTERACTION DETAIL
  // ============================================================
  const renderInteractionDetail = () => {
    const interaction = selectedInteraction;
    const iGuests = getInteractionGuests(interaction.id);
    const vol = volunteers.find(v => v.id === interaction.volunteer_id);
    return (
      <div>
        <div style={{ padding: "24px 20px 20px", background: "linear-gradient(135deg, #E85D26, #C94A15)", color: "#fff" }}>
          <button onClick={() => setSelectedInteraction(null)} style={{ background: "none", border: "none", color: "#fff", cursor: "pointer", display: "flex", alignItems: "center", gap: "6px", fontSize: "14px", fontFamily: "inherit", marginBottom: "12px", padding: 0 }}><ArrowLeft size={18} /> Back</button>
          <h1 style={{ fontSize: "20px", fontWeight: 700, margin: "0 0 6px" }}>{interaction.name}</h1>
          <div style={{ display: "flex", gap: "12px", fontSize: "13px", opacity: 0.85 }}>
            <span style={{ display: "flex", alignItems: "center", gap: "4px" }}><Clock size={13} /> {formatDate(interaction.date)}</span>
            <Badge style={{ background: "rgba(255,255,255,0.2)", color: "#fff", fontSize: "11px" }}>{interaction.type}</Badge>
          </div>
        </div>
        <div style={{ padding: "20px", paddingBottom: "100px" }}>
          <div style={{ display: "flex", gap: "12px", marginBottom: "20px" }}>
            <div style={{ flex: 1, background: "#fff", borderRadius: "14px", padding: "14px", border: "1px solid #F0EDE8" }}>
              <div style={{ fontSize: "11px", color: "#A39E96", marginBottom: "4px", textTransform: "uppercase", fontWeight: 600 }}>Centre</div>
              <div style={{ fontSize: "14px", fontWeight: 600, color: "#2D2A26", display: "flex", alignItems: "center", gap: "4px" }}><MapPin size={14} color="#E85D26" /> {getCentreName(interaction.centre_id)}</div>
            </div>
            <div style={{ flex: 1, background: "#fff", borderRadius: "14px", padding: "14px", border: "1px solid #F0EDE8" }}>
              <div style={{ fontSize: "11px", color: "#A39E96", marginBottom: "4px", textTransform: "uppercase", fontWeight: 600 }}>Volunteer</div>
              <div style={{ fontSize: "14px", fontWeight: 600, color: "#2D2A26", display: "flex", alignItems: "center", gap: "4px" }}><User size={14} color="#E85D26" /> {vol?.name || "Unknown"}</div>
            </div>
          </div>
          <div style={{ marginBottom: "20px" }}>
            <h3 style={{ fontSize: "14px", fontWeight: 700, color: "#2D2A26", margin: "0 0 10px" }}>Guests ({iGuests.length})</h3>
            {iGuests.map(guest => (
              <div key={guest.id} onClick={() => { setSelectedInteraction(null); setSelectedGuest(guest); }}
                style={{ background: "#fff", borderRadius: "12px", padding: "12px 14px", border: "1px solid #F0EDE8", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "8px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <div style={{ width: "36px", height: "36px", borderRadius: "10px", background: "#F5F2ED", display: "flex", alignItems: "center", justifyContent: "center" }}><User size={16} color="#A39E96" /></div>
                  <div>
                    <div style={{ fontSize: "14px", fontWeight: 600, color: "#2D2A26" }}>{guest.name}</div>
                    <div style={{ fontSize: "12px", color: "#A39E96" }}>{guest.title}</div>
                  </div>
                </div>
                <Badge style={getCategoryStyle(guest.category)}>{getCategoryLabel(guest.category)}</Badge>
              </div>
            ))}
          </div>
          <div>
            <h3 style={{ fontSize: "14px", fontWeight: 700, color: "#2D2A26", margin: "0 0 10px" }}>Details</h3>
            <div style={{ background: "#fff", borderRadius: "14px", padding: "16px", border: "1px solid #F0EDE8", fontSize: "14px", color: "#4A4540", lineHeight: 1.7 }}>{interaction.details}</div>
          </div>
        </div>
      </div>
    );
  };

  // ============================================================
  // GUESTS LIST
  // ============================================================
  const renderGuests = () => (
    <div>
      <div style={{ padding: "24px 20px 16px", background: "linear-gradient(135deg, #E85D26, #C94A15)", color: "#fff" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <button onClick={() => setSidebarOpen(true)} style={{ background: "none", border: "none", color: "#fff", cursor: "pointer" }}><Menu size={22} /></button>
          <h1 style={{ fontSize: "18px", fontWeight: 700, margin: 0 }}>Guests</h1>
          <div style={{ width: 22 }} />
        </div>
      </div>
      <div style={{ padding: "16px 20px" }}>
        <SearchBar value={searchQuery} onChange={setSearchQuery} placeholder="Search guests..." />
        <div style={{ display: "flex", gap: "8px", overflowX: "auto", padding: "12px 0", scrollbarWidth: "none" }}>
          <FilterChip label="All" active={categoryFilter === "all"} onClick={() => setCategoryFilter("all")} />
          {GUEST_CATEGORIES.map(cat => <FilterChip key={cat.id} label={cat.label} active={categoryFilter === cat.id} onClick={() => setCategoryFilter(categoryFilter === cat.id ? "all" : cat.id)} color={cat.color} />)}
        </div>
      </div>
      <div style={{ padding: "0 20px 100px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
        {filteredGuests.length === 0 ? <div style={{ gridColumn: "1/-1" }}><EmptyState icon={Users} title="No guests found" description="Try adjusting your filters" /></div> :
          filteredGuests.map(guest => (
            <div key={guest.id} onClick={() => setSelectedGuest(guest)}
              style={{ background: "#fff", borderRadius: "16px", overflow: "hidden", boxShadow: "0 1px 4px rgba(0,0,0,0.06)", border: "1px solid #F0EDE8", cursor: "pointer" }}>
              <div style={{ position: "relative" }}>
                <Badge style={{ ...getCategoryStyle(guest.category), position: "absolute", top: "10px", left: "10px", zIndex: 1 }}>{getCategoryLabel(guest.category)}</Badge>
                <div style={{ height: "80px", background: "#F5F2ED", display: "flex", alignItems: "center", justifyContent: "center" }}><User size={28} color="#C4BFB7" /></div>
              </div>
              <div style={{ padding: "12px" }}>
                <div style={{ fontSize: "14px", fontWeight: 600, color: "#2D2A26", marginBottom: "2px", display: "flex", alignItems: "center", gap: "4px" }}>{guest.name}{guest.starred && <Star size={12} fill="#D97706" color="#D97706" />}</div>
                <div style={{ fontSize: "11px", color: "#6B6560" }}>{guest.title}</div>
                <div style={{ fontSize: "11px", color: "#A39E96", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", marginTop: "2px" }}>{guest.organization}</div>
              </div>
            </div>
          ))}
      </div>
      <FAB onClick={() => setShowCreateGuest(true)} />
    </div>
  );

  // ============================================================
  // GUEST DETAIL WITH TIMELINE
  // ============================================================
  const renderGuestDetail = () => {
    const guest = selectedGuest;
    const timeline = getGuestTimeline(guest.id);
    const guestVols = getGuestVolunteers(guest.id);
    const lastInteraction = getGuestLastInteraction(guest.id);

    return (
      <div>
        <div style={{ padding: "24px 20px 20px", background: "linear-gradient(135deg, #E85D26, #C94A15)", color: "#fff" }}>
          <button onClick={() => setSelectedGuest(null)} style={{ background: "none", border: "none", color: "#fff", cursor: "pointer", display: "flex", alignItems: "center", gap: "6px", fontSize: "14px", fontFamily: "inherit", marginBottom: "16px", padding: 0 }}><ArrowLeft size={18} /> Back</button>
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <div style={{ width: "56px", height: "56px", borderRadius: "16px", background: "rgba(255,255,255,0.2)", display: "flex", alignItems: "center", justifyContent: "center" }}><User size={28} color="#fff" /></div>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <h1 style={{ fontSize: "20px", fontWeight: 700, margin: 0 }}>{guest.name}</h1>
                <button onClick={(e) => { e.stopPropagation(); toggleGuestStar(guest); }} style={{ background: "none", border: "none", cursor: "pointer", padding: 0 }}>
                  <Star size={16} fill={guest.starred ? "#FFD700" : "none"} color={guest.starred ? "#FFD700" : "#fff"} />
                </button>
              </div>
              <div style={{ fontSize: "13px", opacity: 0.85, marginTop: "2px" }}>{guest.title}</div>
              <div style={{ display: "flex", gap: "8px", marginTop: "6px" }}>
                <Badge style={{ ...getCategoryStyle(guest.category), fontSize: "10px" }}>{getCategoryLabel(guest.category)}</Badge>
                <Badge style={{ background: "rgba(255,255,255,0.2)", color: "#fff", fontSize: "10px" }}>{getCentreName(guest.centre_id)}</Badge>
              </div>
            </div>
          </div>
        </div>
        <div style={{ padding: "20px", paddingBottom: "100px" }}>
          {/* Stats */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "10px", marginBottom: "20px" }}>
            <div style={{ background: "#fff", borderRadius: "12px", padding: "12px", textAlign: "center", border: "1px solid #F0EDE8" }}>
              <div style={{ fontSize: "22px", fontWeight: 700, color: "#E85D26" }}>{timeline.length}</div>
              <div style={{ fontSize: "11px", color: "#A39E96" }}>Interactions</div>
            </div>
            <div style={{ background: "#fff", borderRadius: "12px", padding: "12px", textAlign: "center", border: "1px solid #F0EDE8" }}>
              <div style={{ fontSize: "22px", fontWeight: 700, color: "#2563EB" }}>{guestVols.length}</div>
              <div style={{ fontSize: "11px", color: "#A39E96" }}>Volunteers</div>
            </div>
            <div style={{ background: "#fff", borderRadius: "12px", padding: "12px", textAlign: "center", border: "1px solid #F0EDE8" }}>
              <div style={{ fontSize: "13px", fontWeight: 600, color: "#059669" }}>{getRelativeTime(lastInteraction)}</div>
              <div style={{ fontSize: "11px", color: "#A39E96" }}>Last Contact</div>
            </div>
          </div>
          {/* Contact */}
          <div style={{ marginBottom: "20px" }}>
            <h3 style={{ fontSize: "14px", fontWeight: 700, color: "#2D2A26", margin: "0 0 10px" }}>Contact</h3>
            <div style={{ background: "#fff", borderRadius: "14px", border: "1px solid #F0EDE8", overflow: "hidden" }}>
              {guest.phone && <div style={{ padding: "12px 16px", display: "flex", alignItems: "center", gap: "10px", borderBottom: "1px solid #F5F2ED" }}><Phone size={16} color="#E85D26" /><span style={{ fontSize: "14px", color: "#4A4540" }}>{guest.phone}</span></div>}
              {guest.email && <div style={{ padding: "12px 16px", display: "flex", alignItems: "center", gap: "10px", borderBottom: "1px solid #F5F2ED" }}><Mail size={16} color="#E85D26" /><span style={{ fontSize: "14px", color: "#4A4540" }}>{guest.email}</span></div>}
              {guest.organization && <div style={{ padding: "12px 16px", display: "flex", alignItems: "center", gap: "10px" }}><Building size={16} color="#E85D26" /><span style={{ fontSize: "14px", color: "#4A4540" }}>{guest.organization}</span></div>}
            </div>
          </div>
          {/* Notes */}
          {guest.notes && (
            <div style={{ marginBottom: "20px" }}>
              <h3 style={{ fontSize: "14px", fontWeight: 700, color: "#2D2A26", margin: "0 0 10px" }}>Notes</h3>
              <div style={{ background: "#FFF9F5", borderRadius: "14px", padding: "14px 16px", border: "1px solid #F5E6D8", fontSize: "14px", color: "#6B6560", lineHeight: 1.6 }}>{guest.notes}</div>
            </div>
          )}
          {/* Volunteers */}
          <div style={{ marginBottom: "20px" }}>
            <h3 style={{ fontSize: "14px", fontWeight: 700, color: "#2D2A26", margin: "0 0 10px" }}>Volunteer Contacts</h3>
            {guestVols.map(vol => (
              <div key={vol.id} style={{ background: "#fff", borderRadius: "12px", padding: "12px 14px", border: "1px solid #F0EDE8", display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
                <div style={{ width: "36px", height: "36px", borderRadius: "10px", background: "#EEF2FF", display: "flex", alignItems: "center", justifyContent: "center" }}><User size={16} color="#2563EB" /></div>
                <div>
                  <div style={{ fontSize: "14px", fontWeight: 600, color: "#2D2A26" }}>{vol.name}</div>
                  <div style={{ fontSize: "12px", color: "#A39E96" }}>{vol.role} • {getCentreName(vol.centre_id)}</div>
                </div>
              </div>
            ))}
          </div>
          {/* Timeline */}
          <div>
            <h3 style={{ fontSize: "14px", fontWeight: 700, color: "#2D2A26", margin: "0 0 10px" }}>Interaction Timeline</h3>
            {timeline.length === 0 ? <div style={{ padding: "20px", textAlign: "center", color: "#A39E96", fontSize: "13px" }}>No interactions yet</div> : (
              <div style={{ position: "relative", paddingLeft: "24px" }}>
                <div style={{ position: "absolute", left: "8px", top: "8px", bottom: "8px", width: "2px", background: "linear-gradient(to bottom, #E85D26, #F0EDE8)" }} />
                {timeline.map((item, idx) => {
                  const vol = volunteers.find(v => v.id === item.volunteer_id);
                  return (
                    <div key={item.id} style={{ position: "relative", marginBottom: "16px" }}>
                      <div style={{ position: "absolute", left: "-20px", top: "8px", width: "14px", height: "14px", borderRadius: "50%", background: idx === 0 ? "#E85D26" : "#E8E4DE", border: "3px solid #FAFAF8" }} />
                      <div onClick={() => { setSelectedGuest(null); setSelectedInteraction(item); }}
                        style={{ background: "#fff", borderRadius: "14px", padding: "14px 16px", border: "1px solid #F0EDE8", cursor: "pointer" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
                          <div style={{ fontSize: "14px", fontWeight: 600, color: "#2D2A26" }}>{item.name}</div>
                          <Badge style={{ background: "#F5F2ED", color: "#6B6560", fontSize: "10px" }}>{item.type}</Badge>
                        </div>
                        <div style={{ fontSize: "12px", color: "#6B6560", marginBottom: "6px", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{item.details}</div>
                        <div style={{ display: "flex", justifyContent: "space-between" }}>
                          <span style={{ fontSize: "11px", color: "#A39E96" }}>{formatDateShort(item.date)}</span>
                          <span style={{ fontSize: "11px", color: "#A39E96" }}>by {vol?.name}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  // ============================================================
  // CALENDAR
  // ============================================================
  const renderCalendar = () => {
    const now = new Date();
    const upcoming = filteredEvents.filter(e => new Date(e.date) >= now);
    const past = filteredEvents.filter(e => new Date(e.date) < now).reverse();

    return (
      <div>
        <div style={{ padding: "24px 20px 16px", background: "linear-gradient(135deg, #E85D26, #C94A15)", color: "#fff" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <button onClick={() => setSidebarOpen(true)} style={{ background: "none", border: "none", color: "#fff", cursor: "pointer" }}><Menu size={22} /></button>
            <h1 style={{ fontSize: "18px", fontWeight: 700, margin: 0 }}>Calendar</h1>
            <div style={{ width: 22 }} />
          </div>
        </div>
        <div style={{ padding: "16px 20px" }}>
          <SearchBar value={searchQuery} onChange={setSearchQuery} placeholder="Search events..." />
        </div>
        <div style={{ padding: "0 20px 100px" }}>
          <h3 style={{ fontSize: "15px", fontWeight: 700, color: "#2D2A26", margin: "0 0 12px", display: "flex", alignItems: "center", gap: "6px" }}><div style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#059669" }} /> Upcoming</h3>
          {upcoming.length === 0 ? <div style={{ padding: "20px", textAlign: "center", color: "#A39E96", fontSize: "13px", marginBottom: "20px" }}>No upcoming events</div> :
            upcoming.map(event => (
              <div key={event.id} style={{ background: "#fff", borderRadius: "14px", padding: "16px", border: "1px solid #F0EDE8", marginBottom: "10px", borderLeft: "4px solid #059669" }}>
                <div style={{ display: "flex", gap: "14px", alignItems: "flex-start" }}>
                  <div style={{ width: "48px", height: "48px", borderRadius: "12px", background: "#F0FDF4", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <div style={{ fontSize: "16px", fontWeight: 700, color: "#059669" }}>{new Date(event.date + "T00:00:00").getDate()}</div>
                    <div style={{ fontSize: "10px", color: "#059669", textTransform: "uppercase", fontWeight: 600 }}>{new Date(event.date + "T00:00:00").toLocaleDateString("en-AU", { month: "short" })}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: "15px", fontWeight: 600, color: "#2D2A26", marginBottom: "4px" }}>{event.name}</div>
                    <div style={{ fontSize: "12px", color: "#A39E96", display: "flex", alignItems: "center", gap: "3px" }}><MapPin size={11} /> {event.location}</div>
                  </div>
                </div>
              </div>
            ))}
          <h3 style={{ fontSize: "15px", fontWeight: 700, color: "#2D2A26", margin: "20px 0 12px", display: "flex", alignItems: "center", gap: "6px" }}><div style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#A39E96" }} /> Past</h3>
          {past.map(event => (
            <div key={event.id} style={{ background: "#FAFAF8", borderRadius: "14px", padding: "14px 16px", border: "1px solid #F0EDE8", marginBottom: "8px", opacity: 0.8 }}>
              <div style={{ fontSize: "14px", fontWeight: 600, color: "#6B6560" }}>{event.name}</div>
              <div style={{ fontSize: "12px", color: "#A39E96" }}>{formatDateShort(event.date)} • {event.location}</div>
            </div>
          ))}
        </div>
        <FAB onClick={() => setShowCreateEvent(true)} />
      </div>
    );
  };

  // ============================================================
  // ANALYTICS
  // ============================================================
  const renderAnalytics = () => {
    const byType = {};
    interactions.forEach(i => { byType[i.type] = (byType[i.type] || 0) + 1; });
    const sortedTypes = Object.entries(byType).sort((a, b) => b[1] - a[1]);
    const maxCount = sortedTypes[0]?.[1] || 1;

    const byCat = {};
    guests.forEach(g => { const l = getCategoryLabel(g.category); byCat[l] = (byCat[l] || 0) + 1; });

    const topGuests = [...guests].sort((a, b) => getGuestTimeline(b.id).length - getGuestTimeline(a.id).length).slice(0, 5);

    return (
      <div>
        <div style={{ padding: "24px 20px 16px", background: "linear-gradient(135deg, #E85D26, #C94A15)", color: "#fff" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <button onClick={() => setSidebarOpen(true)} style={{ background: "none", border: "none", color: "#fff", cursor: "pointer" }}><Menu size={22} /></button>
            <h1 style={{ fontSize: "18px", fontWeight: 700, margin: 0 }}>Analytics</h1>
            <div style={{ width: 22 }} />
          </div>
        </div>
        <div style={{ padding: "20px", paddingBottom: "100px" }}>
          <div style={{ marginBottom: "24px" }}>
            <h3 style={{ fontSize: "15px", fontWeight: 700, color: "#2D2A26", margin: "0 0 12px" }}>Interactions by Type</h3>
            <div style={{ background: "#fff", borderRadius: "16px", padding: "16px", border: "1px solid #F0EDE8" }}>
              {sortedTypes.map(([type, count]) => (
                <div key={type} style={{ marginBottom: "12px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                    <span style={{ fontSize: "13px", color: "#4A4540" }}>{type}</span>
                    <span style={{ fontSize: "13px", fontWeight: 600, color: "#2D2A26" }}>{count}</span>
                  </div>
                  <div style={{ height: "6px", borderRadius: "3px", background: "#F0EDE8" }}>
                    <div style={{ height: "100%", borderRadius: "3px", background: "linear-gradient(90deg, #E85D26, #F09D6A)", width: `${(count / maxCount) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div style={{ marginBottom: "24px" }}>
            <h3 style={{ fontSize: "15px", fontWeight: 700, color: "#2D2A26", margin: "0 0 12px" }}>Guests by Category</h3>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
              {Object.entries(byCat).map(([label, count]) => {
                const cat = GUEST_CATEGORIES.find(c => c.label === label);
                return (
                  <div key={label} style={{ background: "#fff", borderRadius: "14px", padding: "14px", border: "1px solid #F0EDE8", textAlign: "center" }}>
                    <div style={{ fontSize: "24px", fontWeight: 700, color: cat?.color || "#6B6560" }}>{count}</div>
                    <div style={{ fontSize: "12px", color: "#A39E96" }}>{label}</div>
                  </div>
                );
              })}
            </div>
          </div>
          <div>
            <h3 style={{ fontSize: "15px", fontWeight: 700, color: "#2D2A26", margin: "0 0 12px" }}>Most Active Guests</h3>
            <div style={{ background: "#fff", borderRadius: "16px", border: "1px solid #F0EDE8", overflow: "hidden" }}>
              {topGuests.map((guest, idx) => (
                <div key={guest.id} onClick={() => setSelectedGuest(guest)}
                  style={{ padding: "12px 16px", display: "flex", alignItems: "center", gap: "12px", borderBottom: idx < topGuests.length - 1 ? "1px solid #F5F2ED" : "none", cursor: "pointer" }}>
                  <div style={{ width: "28px", height: "28px", borderRadius: "50%", background: idx < 3 ? "#FFF3EE" : "#F5F2ED", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "13px", fontWeight: 700, color: idx < 3 ? "#E85D26" : "#A39E96", flexShrink: 0 }}>{idx + 1}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: "14px", fontWeight: 600, color: "#2D2A26" }}>{guest.name}</div>
                    <div style={{ fontSize: "12px", color: "#A39E96" }}>{guest.organization}</div>
                  </div>
                  <div style={{ fontSize: "14px", fontWeight: 700, color: "#E85D26" }}>{getGuestTimeline(guest.id).length}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  };

  // ============================================================
  // CREATE FORMS
  // ============================================================
  const CreateInteractionForm = () => {
    const [fName, setFName] = useState("");
    const [fDate, setFDate] = useState("");
    const [fType, setFType] = useState("");
    const [fDetails, setFDetails] = useState("");
    const [fGuestIds, setFGuestIds] = useState([]);
    const [fCentre, setFCentre] = useState(volunteer.centre_id);
    const [saving, setSaving] = useState(false);

    return (
      <div>
        <div style={{ padding: "24px 20px 20px", background: "linear-gradient(135deg, #E85D26, #C94A15)", color: "#fff" }}>
          <button onClick={() => setShowCreateInteraction(false)} style={{ background: "none", border: "none", color: "#fff", cursor: "pointer", display: "flex", alignItems: "center", gap: "6px", fontSize: "14px", fontFamily: "inherit", marginBottom: "12px", padding: 0 }}><ArrowLeft size={18} /> Cancel</button>
          <h1 style={{ fontSize: "20px", fontWeight: 700, margin: 0 }}>Create Interaction</h1>
        </div>
        <div style={{ padding: "20px", paddingBottom: "100px" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div>
              <label style={{ fontSize: "13px", fontWeight: 600, color: "#6B6560", display: "block", marginBottom: "6px" }}>Interaction Name *</label>
              <input type="text" value={fName} onChange={e => setFName(e.target.value)} style={{ width: "100%", padding: "12px 14px", borderRadius: "12px", border: "1px solid #E8E4DE", fontSize: "14px", outline: "none", fontFamily: "inherit", boxSizing: "border-box" }} placeholder="e.g. Mandir Visit by Local MP" />
            </div>
            <div>
              <label style={{ fontSize: "13px", fontWeight: 600, color: "#6B6560", display: "block", marginBottom: "6px" }}>Guest(s)</label>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginBottom: "8px" }}>
                {fGuestIds.map(gid => { const g = guests.find(gg => gg.id === gid); return g ? <Badge key={gid} style={{ background: "#FFF3EE", color: "#E85D26", display: "flex", alignItems: "center", gap: "4px", padding: "5px 10px", cursor: "pointer" }}>{g.name} <X size={12} onClick={() => setFGuestIds(p => p.filter(id => id !== gid))} /></Badge> : null; })}
              </div>
              <select onChange={e => { if (e.target.value && !fGuestIds.includes(e.target.value)) setFGuestIds(p => [...p, e.target.value]); e.target.value = ""; }} style={{ width: "100%", padding: "12px 14px", borderRadius: "12px", border: "1px solid #E8E4DE", fontSize: "14px", outline: "none", fontFamily: "inherit", boxSizing: "border-box", color: "#6B6560" }}>
                <option value="">Select a guest...</option>
                {guests.filter(g => !fGuestIds.includes(g.id)).map(g => <option key={g.id} value={g.id}>{g.name} - {g.organization}</option>)}
              </select>
            </div>
            <div>
              <label style={{ fontSize: "13px", fontWeight: 600, color: "#6B6560", display: "block", marginBottom: "6px" }}>Date *</label>
              <input type="date" value={fDate} onChange={e => setFDate(e.target.value)} style={{ width: "100%", padding: "12px 14px", borderRadius: "12px", border: "1px solid #E8E4DE", fontSize: "14px", outline: "none", fontFamily: "inherit", boxSizing: "border-box" }} />
            </div>
            <div>
              <label style={{ fontSize: "13px", fontWeight: 600, color: "#6B6560", display: "block", marginBottom: "6px" }}>Type</label>
              <select value={fType} onChange={e => setFType(e.target.value)} style={{ width: "100%", padding: "12px 14px", borderRadius: "12px", border: "1px solid #E8E4DE", fontSize: "14px", outline: "none", fontFamily: "inherit", boxSizing: "border-box" }}>
                <option value="">Select type...</option>
                {INTERACTION_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label style={{ fontSize: "13px", fontWeight: 600, color: "#6B6560", display: "block", marginBottom: "6px" }}>Details *</label>
              <textarea value={fDetails} onChange={e => setFDetails(e.target.value)} rows={5} style={{ width: "100%", padding: "12px 14px", borderRadius: "12px", border: "1px solid #E8E4DE", fontSize: "14px", outline: "none", fontFamily: "inherit", resize: "vertical", boxSizing: "border-box" }} placeholder="Describe the interaction..." />
            </div>
            <button disabled={saving || !fName || !fDate || !fDetails}
              onClick={async () => { setSaving(true); await createInteraction({ name: fName, date: fDate, type: fType || "Other", details: fDetails, guestIds: fGuestIds, centreId: fCentre }); setSaving(false); }}
              style={{ padding: "14px", borderRadius: "14px", border: "none", fontSize: "15px", fontWeight: 600, background: fName && fDate && fDetails ? "linear-gradient(135deg, #E85D26, #D14E1B)" : "#E8E4DE", color: fName && fDate && fDetails ? "#fff" : "#A39E96", cursor: fName && fDate && fDetails ? "pointer" : "default", fontFamily: "inherit" }}>
              {saving ? "Saving..." : "Save Interaction"}
            </button>
          </div>
        </div>
      </div>
    );
  };

  const CreateGuestForm = () => {
    const [gName, setGName] = useState("");
    const [gTitle, setGTitle] = useState("");
    const [gCat, setGCat] = useState("community");
    const [gPhone, setGPhone] = useState("");
    const [gEmail, setGEmail] = useState("");
    const [gOrg, setGOrg] = useState("");
    const [gNotes, setGNotes] = useState("");
    const [saving, setSaving] = useState(false);

    return (
      <div>
        <div style={{ padding: "24px 20px 20px", background: "linear-gradient(135deg, #E85D26, #C94A15)", color: "#fff" }}>
          <button onClick={() => setShowCreateGuest(false)} style={{ background: "none", border: "none", color: "#fff", cursor: "pointer", display: "flex", alignItems: "center", gap: "6px", fontSize: "14px", fontFamily: "inherit", marginBottom: "12px", padding: 0 }}><ArrowLeft size={18} /> Cancel</button>
          <h1 style={{ fontSize: "20px", fontWeight: 700, margin: 0 }}>Add Guest</h1>
        </div>
        <div style={{ padding: "20px", paddingBottom: "100px" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div><label style={{ fontSize: "13px", fontWeight: 600, color: "#6B6560", display: "block", marginBottom: "6px" }}>Name *</label><input type="text" value={gName} onChange={e => setGName(e.target.value)} style={{ width: "100%", padding: "12px 14px", borderRadius: "12px", border: "1px solid #E8E4DE", fontSize: "14px", outline: "none", fontFamily: "inherit", boxSizing: "border-box" }} /></div>
            <div><label style={{ fontSize: "13px", fontWeight: 600, color: "#6B6560", display: "block", marginBottom: "6px" }}>Title</label><input type="text" value={gTitle} onChange={e => setGTitle(e.target.value)} style={{ width: "100%", padding: "12px 14px", borderRadius: "12px", border: "1px solid #E8E4DE", fontSize: "14px", outline: "none", fontFamily: "inherit", boxSizing: "border-box" }} /></div>
            <div><label style={{ fontSize: "13px", fontWeight: 600, color: "#6B6560", display: "block", marginBottom: "6px" }}>Category</label><select value={gCat} onChange={e => setGCat(e.target.value)} style={{ width: "100%", padding: "12px 14px", borderRadius: "12px", border: "1px solid #E8E4DE", fontSize: "14px", outline: "none", fontFamily: "inherit", boxSizing: "border-box" }}>{GUEST_CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}</select></div>
            <div><label style={{ fontSize: "13px", fontWeight: 600, color: "#6B6560", display: "block", marginBottom: "6px" }}>Organization</label><input type="text" value={gOrg} onChange={e => setGOrg(e.target.value)} style={{ width: "100%", padding: "12px 14px", borderRadius: "12px", border: "1px solid #E8E4DE", fontSize: "14px", outline: "none", fontFamily: "inherit", boxSizing: "border-box" }} /></div>
            <div><label style={{ fontSize: "13px", fontWeight: 600, color: "#6B6560", display: "block", marginBottom: "6px" }}>Phone</label><input type="tel" value={gPhone} onChange={e => setGPhone(e.target.value)} style={{ width: "100%", padding: "12px 14px", borderRadius: "12px", border: "1px solid #E8E4DE", fontSize: "14px", outline: "none", fontFamily: "inherit", boxSizing: "border-box" }} /></div>
            <div><label style={{ fontSize: "13px", fontWeight: 600, color: "#6B6560", display: "block", marginBottom: "6px" }}>Email</label><input type="email" value={gEmail} onChange={e => setGEmail(e.target.value)} style={{ width: "100%", padding: "12px 14px", borderRadius: "12px", border: "1px solid #E8E4DE", fontSize: "14px", outline: "none", fontFamily: "inherit", boxSizing: "border-box" }} /></div>
            <div><label style={{ fontSize: "13px", fontWeight: 600, color: "#6B6560", display: "block", marginBottom: "6px" }}>Notes</label><textarea value={gNotes} onChange={e => setGNotes(e.target.value)} rows={3} style={{ width: "100%", padding: "12px 14px", borderRadius: "12px", border: "1px solid #E8E4DE", fontSize: "14px", outline: "none", fontFamily: "inherit", resize: "vertical", boxSizing: "border-box" }} /></div>
            <button disabled={saving || !gName}
              onClick={async () => { setSaving(true); await createGuest({ name: gName, title: gTitle, category: gCat, phone: gPhone, email: gEmail, organization: gOrg, notes: gNotes }); setSaving(false); }}
              style={{ padding: "14px", borderRadius: "14px", border: "none", fontSize: "15px", fontWeight: 600, background: gName ? "linear-gradient(135deg, #E85D26, #D14E1B)" : "#E8E4DE", color: gName ? "#fff" : "#A39E96", cursor: gName ? "pointer" : "default", fontFamily: "inherit" }}>
              {saving ? "Saving..." : "Save Guest"}
            </button>
          </div>
        </div>
      </div>
    );
  };

  const CreateEventForm = () => {
    const [eName, setEName] = useState("");
    const [eDate, setEDate] = useState("");
    const [eDesc, setEDesc] = useState("");
    const [eLocation, setELocation] = useState("");
    const [eType, setEType] = useState("");
    const [saving, setSaving] = useState(false);

    return (
      <div>
        <div style={{ padding: "24px 20px 20px", background: "linear-gradient(135deg, #E85D26, #C94A15)", color: "#fff" }}>
          <button onClick={() => setShowCreateEvent(false)} style={{ background: "none", border: "none", color: "#fff", cursor: "pointer", display: "flex", alignItems: "center", gap: "6px", fontSize: "14px", fontFamily: "inherit", marginBottom: "12px", padding: 0 }}><ArrowLeft size={18} /> Cancel</button>
          <h1 style={{ fontSize: "20px", fontWeight: 700, margin: 0 }}>Create Event</h1>
        </div>
        <div style={{ padding: "20px", paddingBottom: "100px" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div><label style={{ fontSize: "13px", fontWeight: 600, color: "#6B6560", display: "block", marginBottom: "6px" }}>Name *</label><input type="text" value={eName} onChange={e => setEName(e.target.value)} style={{ width: "100%", padding: "12px 14px", borderRadius: "12px", border: "1px solid #E8E4DE", fontSize: "14px", outline: "none", fontFamily: "inherit", boxSizing: "border-box" }} /></div>
            <div><label style={{ fontSize: "13px", fontWeight: 600, color: "#6B6560", display: "block", marginBottom: "6px" }}>Date *</label><input type="date" value={eDate} onChange={e => setEDate(e.target.value)} style={{ width: "100%", padding: "12px 14px", borderRadius: "12px", border: "1px solid #E8E4DE", fontSize: "14px", outline: "none", fontFamily: "inherit", boxSizing: "border-box" }} /></div>
            <div><label style={{ fontSize: "13px", fontWeight: 600, color: "#6B6560", display: "block", marginBottom: "6px" }}>Type</label><select value={eType} onChange={e => setEType(e.target.value)} style={{ width: "100%", padding: "12px 14px", borderRadius: "12px", border: "1px solid #E8E4DE", fontSize: "14px", outline: "none", fontFamily: "inherit", boxSizing: "border-box" }}><option value="">Select type...</option>{INTERACTION_TYPES.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
            <div><label style={{ fontSize: "13px", fontWeight: 600, color: "#6B6560", display: "block", marginBottom: "6px" }}>Location</label><input type="text" value={eLocation} onChange={e => setELocation(e.target.value)} style={{ width: "100%", padding: "12px 14px", borderRadius: "12px", border: "1px solid #E8E4DE", fontSize: "14px", outline: "none", fontFamily: "inherit", boxSizing: "border-box" }} /></div>
            <div><label style={{ fontSize: "13px", fontWeight: 600, color: "#6B6560", display: "block", marginBottom: "6px" }}>Description</label><textarea value={eDesc} onChange={e => setEDesc(e.target.value)} rows={3} style={{ width: "100%", padding: "12px 14px", borderRadius: "12px", border: "1px solid #E8E4DE", fontSize: "14px", outline: "none", fontFamily: "inherit", resize: "vertical", boxSizing: "border-box" }} /></div>
            <button disabled={saving || !eName || !eDate}
              onClick={async () => { setSaving(true); await createEvent({ name: eName, date: eDate, type: eType || "Other", location: eLocation, description: eDesc }); setSaving(false); }}
              style={{ padding: "14px", borderRadius: "14px", border: "none", fontSize: "15px", fontWeight: 600, background: eName && eDate ? "linear-gradient(135deg, #E85D26, #D14E1B)" : "#E8E4DE", color: eName && eDate ? "#fff" : "#A39E96", cursor: eName && eDate ? "pointer" : "default", fontFamily: "inherit" }}>
              {saving ? "Saving..." : "Save Event"}
            </button>
          </div>
        </div>
      </div>
    );
  };

  // ============================================================
  // SIDEBAR
  // ============================================================
  const renderSidebar = () => (
    <>
      <div onClick={() => setSidebarOpen(false)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", zIndex: 100 }} />
      <div style={{ position: "fixed", top: 0, left: 0, bottom: 0, width: "280px", background: "#fff", zIndex: 101, boxShadow: "4px 0 20px rgba(0,0,0,0.1)", display: "flex", flexDirection: "column" }}>
        <div style={{ padding: "32px 20px 20px", background: "linear-gradient(135deg, #E85D26, #C94A15)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "12px" }}>
            <div style={{ width: "48px", height: "48px", borderRadius: "14px", background: "rgba(255,255,255,0.2)", display: "flex", alignItems: "center", justifyContent: "center" }}><User size={24} color="#fff" /></div>
            <div style={{ color: "#fff" }}>
              <div style={{ fontSize: "16px", fontWeight: 700 }}>{volunteer.name}</div>
              <div style={{ fontSize: "12px", opacity: 0.8 }}>{volunteer.role}</div>
            </div>
          </div>
          <Badge style={{ background: "rgba(255,255,255,0.2)", color: "#fff", fontSize: "10px" }}>{getCentreName(volunteer.centre_id)}</Badge>
        </div>
        <div style={{ flex: 1, padding: "8px 12px" }}>
          {[
            { id: "dashboard", icon: Home, label: "Dashboard" },
            { id: "interactions", icon: MessageSquare, label: "Interactions" },
            { id: "guests", icon: Users, label: "Guests" },
            { id: "calendar", icon: Calendar, label: "Calendar" },
            { id: "analytics", icon: BarChart3, label: "Analytics" },
          ].map(item => (
            <button key={item.id}
              onClick={() => { setActiveTab(item.id); setSidebarOpen(false); resetFilters(); resetViews(); }}
              style={{ width: "100%", padding: "12px 14px", borderRadius: "10px", border: "none", background: activeTab === item.id ? "#FFF3EE" : "transparent", color: activeTab === item.id ? "#E85D26" : "#4A4540", fontSize: "14px", fontWeight: activeTab === item.id ? 600 : 500, cursor: "pointer", display: "flex", alignItems: "center", gap: "10px", textAlign: "left", fontFamily: "inherit", marginBottom: "2px" }}>
              <item.icon size={18} />{item.label}
            </button>
          ))}
        </div>
        <div style={{ padding: "12px" }}>
          <button onClick={handleLogout}
            style={{ width: "100%", padding: "12px 14px", borderRadius: "10px", border: "none", background: "#FEF2F2", color: "#DC2626", fontSize: "14px", fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", gap: "10px", fontFamily: "inherit" }}>
            <LogOut size={18} /> Sign Out
          </button>
        </div>
        <div style={{ padding: "12px 20px 16px", borderTop: "1px solid #F0EDE8" }}>
          <div style={{ fontSize: "11px", color: "#A39E96", textAlign: "center" }}>COPR Interactions v2.0</div>
        </div>
      </div>
    </>
  );

  // ============================================================
  // BOTTOM NAV 
  // ============================================================
  const renderBottomNav = () => (
    <div style={{ position: "fixed", bottom: 0, left: 0, right: 0, background: "#fff", borderTop: "1px solid #F0EDE8", display: "flex", justifyContent: "space-around", padding: "8px 0 12px", zIndex: 40, boxShadow: "0 -2px 10px rgba(0,0,0,0.04)" }}>
      {[
        { id: "dashboard", icon: Home, label: "Home" },
        { id: "interactions", icon: MessageSquare, label: "Interactions" },
        { id: "guests", icon: Users, label: "Guests" },
        { id: "calendar", icon: Calendar, label: "Calendar" },
        { id: "analytics", icon: BarChart3, label: "Analytics" },
      ].map(item => (
        <button key={item.id}
          onClick={() => { setActiveTab(item.id); resetFilters(); resetViews(); }}
          style={{ background: "none", border: "none", cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: "3px", padding: "4px 8px", color: activeTab === item.id ? "#E85D26" : "#A39E96", fontFamily: "inherit", minWidth: "48px" }}>
          <item.icon size={20} strokeWidth={activeTab === item.id ? 2.5 : 1.5} />
          <span style={{ fontSize: "10px", fontWeight: activeTab === item.id ? 700 : 500 }}>{item.label}</span>
        </button>
      ))}
    </div>
  );

  // ============================================================
  // MAIN RENDER
  // ============================================================
  const renderContent = () => {
    if (showCreateInteraction) return <CreateInteractionForm />;
    if (showCreateGuest) return <CreateGuestForm />;
    if (showCreateEvent) return <CreateEventForm />;
    if (selectedInteraction) return renderInteractionDetail();
    if (selectedGuest) return renderGuestDetail();
    switch (activeTab) {
      case "dashboard": return renderDashboard();
      case "interactions": return renderInteractions();
      case "guests": return renderGuests();
      case "calendar": return renderCalendar();
      case "analytics": return renderAnalytics();
      default: return renderDashboard();
    }
  };

  return (
    <div style={{ maxWidth: "430px", margin: "0 auto", minHeight: "100vh", background: "#FAFAF8", fontFamily: "'SF Pro Display', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif", position: "relative" }}>
      {sidebarOpen && renderSidebar()}
      <div style={{ paddingBottom: "60px" }}>{renderContent()}</div>
      {!showCreateInteraction && !showCreateGuest && !showCreateEvent && !selectedInteraction && !selectedGuest && renderBottomNav()}
    </div>
  );
}
