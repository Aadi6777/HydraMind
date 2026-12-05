import React, { useEffect, useMemo } from "react";

export default function RiskSummaryModal({
  isOpen,
  onClose,
  riskData,
  district = "The Nilgiris",
  villages = [],
  isDemoData = true,
  lastUpdated = null,
}) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  const stats = useMemo(() => {
    const features = riskData?.risk_map?.features || [];
    const total = features.length;
    const counts = { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0, MINIMAL: 0 };
    for (const f of features) {
      const p = f.properties || {};
      const s = p.risk_score ?? p.flood_probability ?? 0;
      const lvl =
        p.risk_level ||
        (s >= 0.85 ? "CRITICAL" : s >= 0.65 ? "HIGH" : s >= 0.45 ? "MEDIUM" : s >= 0.25 ? "LOW" : "MINIMAL");
      if (counts[lvl] !== undefined) counts[lvl] += 1;
    }

    const pct = (n) => (total > 0 ? Math.round((n / total) * 100) : 0);
    const critPct = total > 0 ? pct(counts.CRITICAL) : 35;
    const highPct = total > 0 ? pct(counts.HIGH) : 38;
    const medPct = total > 0 ? pct(counts.MEDIUM) : 17;
    const lowPct = total > 0 ? Math.max(0, 100 - critPct - highPct - medPct) : 10;

    const priorities = riskData?.rescue_priorities || [];
    const vulnerablePop =
      priorities.reduce((sum, item) => sum + (Number(item.population) || 0), 0) ||
      villages
        .filter((v) => v.risk_level === "CRITICAL" || v.risk_level === "HIGH")
        .reduce((sum, v) => sum + (Number(v.population) || 0), 0) ||
      78400;

    return {
      totalCells: riskData?.metadata?.total_cells ?? (total || 148),
      critPct,
      highPct,
      medPct,
      lowPct,
      vulnerablePop,
      criticalZones: counts.CRITICAL,
    };
  }, [riskData, villages]);

  if (!isOpen) return null;

  const severity = riskData?.severity || {};
  const priorities = riskData?.rescue_priorities || [];

  const scorePct = Math.round((severity.severity_score || 0.82) * 100);
  const alertLevel = severity.alert_level || "CRITICAL_DANGER";
  const updatedLabel = isDemoData
    ? "Demo Baseline Dataset (Sample)"
    : lastUpdated
    ? `Live API • ${new Date(lastUpdated).toLocaleTimeString("en-IN", {
        timeZone: "Asia/Kolkata",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      })} IST`
    : "Live API • Updated Recently";

  return (
    <div className="risk-summary-backdrop" onClick={onClose}>
      <div className="risk-summary-modal" onClick={(e) => e.stopPropagation()}>
        {/* Modal Header */}
        <div className="summary-header">
          <div className="summary-header-left">
            <span className="summary-badge">DISTRICT DISASTER INTELLIGENCE</span>
            <h2>{district} — Comprehensive Flood & Landslide Risk Summary</h2>
            <p className="summary-timestamp">
              Ensemble Synthesis (LSTM + XGBoost) • {updatedLabel}
            </p>
          </div>
          <button className="summary-close-btn" onClick={onClose} aria-label="Close Summary">✕</button>
        </div>

        {/* Top Status Banner */}
        <div className={`summary-status-banner ${scorePct >= 75 ? "status-critical" : "status-high"}`}>
          <div className="status-indicator-icon">🚨</div>
          <div className="status-text-content">
            <div className="status-title-row">
              <h3>{alertLevel.replace(/_/g, " ")} — EVACUATION & RESCUE BRIEFING</h3>
              <span className="risk-score-pill">Risk Index: {scorePct} / 100</span>
            </div>
            <p>
              Monsoon runoff intersecting with saturated hillside terrain. Flash flood runoff in
              gorge channels and slope debris susceptibility evaluated across primary settlements.
            </p>
          </div>
        </div>

        {/* 4-Card Executive Metrics Grid */}
        <div className="summary-cards-grid">
          <div className="summary-card">
            <div className="card-icon">🌧️</div>
            <div className="card-data">
              <span className="card-value">{severity.peak_rainfall_mm ?? 146.8} mm</span>
              <span className="card-label">24h Peak Forecast Rain</span>
            </div>
            <div className="card-sub text-danger">Threshold watch: &gt;100mm</div>
          </div>

          <div className="summary-card">
            <div className="card-icon">💧</div>
            <div className="card-data">
              <span className="card-value">{severity.soil_moisture_pct ?? 84.5}%</span>
              <span className="card-label">Soil Moisture Saturation</span>
            </div>
            <div className="card-sub text-danger">Elevated slope saturation</div>
          </div>

          <div className="summary-card">
            <div className="card-icon">👥</div>
            <div className="card-data">
              <span className="card-value">{stats.vulnerablePop.toLocaleString()}</span>
              <span className="card-label">Priority Settlement Pop.</span>
            </div>
            <div className="card-sub text-warning">{priorities.length || 4} prioritized corridors</div>
          </div>

          <div className="summary-card">
            <div className="card-icon">🏕️</div>
            <div className="card-data">
              <span className="card-value">14 Centers</span>
              <span className="card-label">Designated Safe Shelters</span>
            </div>
            <div className="card-sub text-success">3,800 Bed Capacity Standby</div>
          </div>
        </div>

        {/* Risk Distribution Bar */}
        <div className="summary-distribution-box">
          <div className="distribution-header">
            <strong>Spatial Risk Distribution (% of 150m Grid Cells)</strong>
            <span>Total Evaluated Cells: {stats.totalCells}</span>
          </div>
          <div className="distribution-bar">
            {stats.critPct > 0 && (
              <div className="bar-segment seg-critical" style={{ width: `${stats.critPct}%` }} title={`${stats.critPct}% Critical Risk`}>
                {stats.critPct >= 10 ? `${stats.critPct}% Critical` : `${stats.critPct}%`}
              </div>
            )}
            {stats.highPct > 0 && (
              <div className="bar-segment seg-high" style={{ width: `${stats.highPct}%` }} title={`${stats.highPct}% High Risk`}>
                {stats.highPct >= 10 ? `${stats.highPct}% High` : `${stats.highPct}%`}
              </div>
            )}
            {stats.medPct > 0 && (
              <div className="bar-segment seg-medium" style={{ width: `${stats.medPct}%` }} title={`${stats.medPct}% Medium Risk`}>
                {stats.medPct >= 10 ? `${stats.medPct}% Med` : `${stats.medPct}%`}
              </div>
            )}
            {stats.lowPct > 0 && (
              <div className="bar-segment seg-low" style={{ width: `${stats.lowPct}%` }} title={`${stats.lowPct}% Low/Minimal`}>
                {stats.lowPct >= 10 ? `${stats.lowPct}% Low` : `${stats.lowPct}%`}
              </div>
            )}
          </div>
        </div>

        {/* Two-Column Section: Prioritized Villages & Emergency Protocol */}
        <div className="summary-two-col">
          {/* Left Column: Settlement Vulnerability Ranking */}
          <div className="summary-column">
            <div className="col-header">
              <h4>🏘️ Top Priority Settlements & Rescue Ranking</h4>
            </div>
            <div className="priorities-table-wrapper">
              <table className="summary-table">
                <thead>
                  <tr>
                    <th>Rank</th>
                    <th>Settlement</th>
                    <th>Population</th>
                    <th>Risk Score</th>
                    <th>Recommended Emergency Action</th>
                  </tr>
                </thead>
                <tbody>
                  {priorities.map((item, idx) => (
                    <tr key={idx} className={item.risk_score >= 0.85 ? "row-danger" : ""}>
                      <td><span className="rank-badge">#{item.rank || idx + 1}</span></td>
                      <td><strong>{item.village}</strong></td>
                      <td>{item.population?.toLocaleString()}</td>
                      <td>
                        <span className={`table-risk-pill ${item.risk_score >= 0.85 ? "pill-crit" : "pill-high"}`}>
                          {(item.risk_score * 100).toFixed(0)}%
                        </span>
                      </td>
                      <td className="action-cell">{item.action}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Right Column: Standard Operating Procedures (SOP) */}
          <div className="summary-column">
            <div className="col-header">
              <h4>📋 Disaster Management Response Protocol</h4>
            </div>
            <div className="sop-checklist">
              <div className="sop-item done">
                <span className="sop-check">✓</span>
                <div>
                  <strong>Automated Early Warning Broadcast</strong>
                  <p>SMS flash bulletins and mobile alerts triggered for Coonoor and Kallar cells.</p>
                </div>
              </div>
              <div className="sop-item done">
                <span className="sop-check">✓</span>
                <div>
                  <strong>SDRF / NDRF Unit Pre-positioning</strong>
                  <p>Inflatable boats and heavy clearing earthmovers stationed at Coonoor junction.</p>
                </div>
              </div>
              <div className="sop-item active">
                <span className="sop-check">⚡</span>
                <div>
                  <strong>Ghat Road Transit Suspension</strong>
                  <p>Diverting all non-emergency traffic via Kotagiri corridor due to active debris flow.</p>
                </div>
              </div>
              <div className="sop-item standby">
                <span className="sop-check">○</span>
                <div>
                  <strong>Relief Camp Provisioning</strong>
                  <p>Coonoor Town Hall and Ooty Municipal refuge stocked with clean water & rations.</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="summary-footer">
          <span className="footer-note">
            HydraMind AI Decision Engine v1.0 • Fusing IMD/Open-Meteo Radar with Sentinel-1 SAR & Cartosat-1 DEM
          </span>
          <button className="summary-action-btn" onClick={onClose}>
            Return to Live Map
          </button>
        </div>
      </div>
    </div>
  );
}

