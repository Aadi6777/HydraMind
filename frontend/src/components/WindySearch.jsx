import React, { useState, useEffect, useRef } from "react";

const QUICK_LOCATIONS = [
  { label: "Nilgiris", value: "Nilgiris", hotspot: true },
  { label: "Coonoor", value: "Coonoor", hotspot: true },
  { label: "Ooty", value: "Ooty", hotspot: true },
  { label: "Kotagiri", value: "Kotagiri", hotspot: true },
  { label: "Kallar", value: "Kallar", hotspot: true },
  { label: "Chennai", value: "Chennai", hotspot: false },
  { label: "Mumbai", value: "Mumbai", hotspot: false },
  { label: "Kerala", value: "Kerala", hotspot: false },
];

export default function WindySearch({
  onSelectLocation,
  onSearchSubmit,
  onQuickCity,
  onToggleLayers,
  activeDistrict = "Nilgiris",
  loading,
}) {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const debounceRef = useRef(null);
  const containerRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) setShowDropdown(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (!query.trim() || query.length < 2) { setSuggestions([]); return; }
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      try {
        const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=6&addressdetails=1`);
        if (!res.ok) return;
        const data = await res.json();
        setSuggestions(data || []);
        setShowDropdown(true);
      } catch (err) { console.error("Search error", err); }
    }, 280);
    return () => clearTimeout(debounceRef.current);
  }, [query]);

  const handleSelect = (item) => {
    const name = item.address?.village || item.address?.suburb || item.address?.town || item.address?.city || item.display_name.split(",")[0];
    setQuery(name);
    setShowDropdown(false);
    if (onSelectLocation) onSelectLocation({ name, lat: parseFloat(item.lat), lon: parseFloat(item.lon), type: item.type || "place" });
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && query.trim()) {
      setShowDropdown(false);
      if (onSearchSubmit) onSearchSubmit(query);
    }
  };

  return (
    <div className="w-search-area" ref={containerRef}>
      <div className="w-search-box">
        <span className="w-search-icon">{loading ? "⏳" : "🔍"}</span>
        <input
          type="text"
          className="w-search-input"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => suggestions.length > 0 && setShowDropdown(true)}
          placeholder="Search district, town, or river basin..."
          aria-label="Search district or location"
        />
        {query && (
          <button
            type="button"
            className="w-search-clear"
            onClick={() => { setQuery(""); setSuggestions([]); }}
            aria-label="Clear search"
          >
            ✕
          </button>
        )}
        <button
          type="button"
          className="w-search-gear"
          title="Map Layers & Basemap Settings"
          aria-label="Toggle Map Layers"
          onClick={() => onToggleLayers && onToggleLayers()}
        >
          ⚙
        </button>
      </div>

      {/* Unified Quick District & Hotspot Chips */}
      <div className="w-quick-chips">
        {QUICK_LOCATIONS.map((city) => {
          const isActive = activeDistrict.toLowerCase().includes(city.value.toLowerCase());
          return (
            <button
              type="button"
              key={city.value}
              className={`w-chip ${city.hotspot ? "w-chip-hotspot" : ""} ${isActive ? "active" : ""}`}
              onClick={() => {
                setQuery(city.label);
                setShowDropdown(false);
                if (onQuickCity) onQuickCity(city.value);
              }}
            >
              {city.label}
            </button>
          );
        })}
      </div>

      {showDropdown && suggestions.length > 0 && (
        <ul className="w-suggestions">
          {suggestions.map((item, idx) => {
            const mainName = item.address?.village || item.address?.suburb || item.address?.town || item.address?.city || item.display_name.split(",")[0];
            return (
              <li key={idx} className="w-suggestion-item" onClick={() => handleSelect(item)}>
                <span className="w-suggestion-icon">📍</span>
                <div className="w-suggestion-text">
                  <strong className="w-suggestion-title">{mainName}</strong>
                  <span className="w-suggestion-sub">{item.display_name}</span>
                </div>
                <span className="w-suggestion-badge">{item.type || "place"}</span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
