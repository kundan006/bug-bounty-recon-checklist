import { useState, useEffect, useRef } from "react";

const TIERS = [
  {
    id: "pre",
    label: "PRE-RECON",
    color: "#64ffda",
    icon: "◈",
    desc: "Scope definition & environment setup",
    items: [
      { id: "p1", text: "Understand scope (in-scope domains, IPs, exclusions)", notes: "Document all wildcard domains, IP ranges, and explicitly excluded assets. Confirm rules of engagement (RoE)." },
      { id: "p2", text: "Set up organized folder structure", notes: "mkdir -p recon/{passive,active,deep,loot,screenshots,wordlists,reports}" },
      { id: "p3", text: "Configure resolvers.txt with valid DNS resolvers", notes: "Use dnsvalidator to verify resolvers. Include 1.1.1.1, 8.8.8.8, and mass-resolve verified public resolvers." },
      { id: "p4", text: "Configure tools & API keys", notes: "Set API keys for Shodan, SecurityTrails, VirusTotal, GitHub, Censys, FOFA in environment variables." },
      { id: "p5", text: "Define target profile (company, tech stack, assets)", notes: "LinkedIn recon, Crunchbase, news articles — understand the business to find attack surface." },
    ],
  },
  {
    id: "t1",
    label: "TIER 1 — PASSIVE",
    color: "#ff6b6b",
    icon: "◉",
    desc: "Zero-touch intelligence gathering",
    items: [
      { id: "t1_1", text: "Passive subdomain enum (subfinder, amass, assetfinder)", notes: "subfinder -d target.com -all -recursive | tee subdomains_subfinder.txt\namass enum -passive -d target.com -o subdomains_amass.txt" },
      { id: "t1_2", text: "Certificate transparency (crt.sh, certspotter)", notes: "curl -s 'https://crt.sh/?q=%.target.com&output=json' | jq -r '.[].name_value' | sort -u\nAlso try: certspotter, Facebook CT API" },
      { id: "t1_3", text: "ASN & IP range discovery", notes: "amass intel -org 'Company Name'\nwhois -h whois.radb.net -- '-i origin AS12345'\nUse bgp.he.net for ASN lookup" },
      { id: "t1_4", text: "Google dorking", notes: "site:target.com filetype:pdf\nsite:target.com inurl:admin\nsite:target.com ext:env OR ext:log OR ext:sql\n\"target.com\" inurl:api" },
      { id: "t1_5", text: "GitHub/GitLab secret hunting", notes: "trufflehog github --org=target-org\ngitleaks detect\nGitHub dork: org:target filename:.env\nCheck commit history, not just latest code." },
      { id: "t1_6", text: "Historical URL collection (gau, waybackurls)", notes: "gau --threads 10 target.com | tee urls_gau.txt\nwaybackurls target.com | tee urls_wayback.txt\nkatana -u target.com -known-files all" },
      { id: "t1_7", text: "Cloud storage enumeration", notes: "S3Scanner, cloud_enum, GrayhatWarfare\nCheck: target.s3.amazonaws.com, target.blob.core.windows.net\nTry permutations: target-dev, target-prod, target-backup" },
      { id: "t1_8", text: "Shodan/Censys/FOFA recon", notes: "shodan search 'ssl:target.com'\ncensys search 'target.com'\nFOFA: domain=\"target.com\"\nLook for exposed services, banners, old IPs." },
      { id: "t1_9", text: "Document metadata extraction", notes: "exiftool *.pdf *.docx *.xlsx\nLook for: usernames, software versions, internal paths, author names.\nFAVIC hash search on Shodan: http.favicon.hash:HASH" },
    ],
  },
  {
    id: "t2",
    label: "TIER 2 — ACTIVE",
    color: "#ffd93d",
    icon: "◆",
    desc: "Direct target interaction",
    items: [
      { id: "t2_1", text: "DNS resolution of all collected subdomains", notes: "cat all_subdomains.txt | dnsx -r resolvers.txt -o resolved.txt\nmassdns -r resolvers.txt -t A subdomains.txt -o S" },
      { id: "t2_2", text: "HTTP probing (httpx)", notes: "cat resolved.txt | httpx -ports 80,443,8080,8443,8888 -title -status-code -tech-detect -o live_hosts.txt\nAdd -follow-redirects -no-color -silent" },
      { id: "t2_3", text: "Port scanning (naabu / nmap)", notes: "naabu -list resolved.txt -p - -o open_ports.txt\nnmap -sV -sC -O --script=default,vuln -iL targets.txt\nFocus on non-standard ports: 8000-9999, 3000, 5000" },
      { id: "t2_4", text: "Screenshots (gowitness / aquatone)", notes: "gowitness file -f live_hosts.txt --screenshot-path ./screenshots\nVisually triage: login panels, admin portals, dev instances, error pages." },
      { id: "t2_5", text: "Directory/file brute force on interesting targets", notes: "ffuf -w /wordlists/raft-large-directories.txt -u https://target.com/FUZZ\nferoxbuster -u https://target.com -w wordlist.txt -x php,asp,aspx,json,txt\nAlways include: .git, .env, .DS_Store, backup.zip, config.json" },
      { id: "t2_6", text: "Virtual host brute force", notes: "ffuf -w vhosts.txt -u https://IP/ -H 'Host: FUZZ.target.com' -fs BASELINE_SIZE\ngobuster vhost -u https://target.com -w vhosts.txt" },
      { id: "t2_7", text: "Technology fingerprinting", notes: "whatweb -a 3 https://target.com\nwappalyzer CLI or browser extension\nRetireJS for outdated JS libraries with known CVEs." },
      { id: "t2_8", text: "Subdomain takeover scanning", notes: "nuclei -l subdomains.txt -t takeovers/\nsubzy run --targets subdomains.txt\nManually verify: CNAME pointing to unclaimed services (S3, GitHub Pages, Heroku, etc.)" },
      { id: "t2_9", text: "WAF/CDN detection & bypass research", notes: "wafw00f https://target.com\nIdentify CDN origin IPs via: old DNS records, Shodan, SecurityTrails, history.\nTest direct-to-origin to bypass WAF." },
    ],
  },
  {
    id: "t3",
    label: "TIER 3 — DEEP",
    color: "#a29bfe",
    icon: "◍",
    desc: "Vulnerability surface analysis",
    items: [
      { id: "t3_1", text: "Collect all JavaScript URLs", notes: "katana -u https://target.com -jc -kf all -o js_urls.txt\ngetJS --url https://target.com --complete\nSubJS for subdomains: subjs -i live_hosts.txt" },
      { id: "t3_2", text: "Extract endpoints from JS", notes: "nuclei -t exposures/tokens/ -l js_files.txt\nLinkFinder: python linkfinder.py -i https://target.com -d -o cli\ngap -t target.com -o endpoints.txt" },
      { id: "t3_3", text: "Hunt for secrets in JS", notes: "nuclei -t exposures/tokens/ -l js_files.txt\ntrufflehog filesystem ./downloaded_js/\nLook for: API keys, JWTs, private keys, hardcoded credentials, internal endpoints." },
      { id: "t3_4", text: "API documentation hunting", notes: "Check: /api/docs, /swagger, /swagger-ui.html, /openapi.json, /api/v1/docs\nGo through Wayback Machine for old API endpoints.\nFuzz /api/ with version numbers: v1, v2, v3, beta, internal" },
      { id: "t3_5", text: "GraphQL detection + introspection", notes: "Check: /graphql, /api/graphql, /v1/graphql\ngraphw00f -f live_hosts.txt\nIf introspection enabled: extract full schema, look for mutations, hidden fields." },
      { id: "t3_6", text: "Cloud bucket deep dive", notes: "Test all CRUD operations: GET, PUT, DELETE, ACL\nCheck cross-account access, unauthenticated listing\nCloudBrute for permutation-based discovery\nAWS CLI: aws s3 ls s3://bucket-name --no-sign-request" },
      { id: "t3_7", text: "CORS testing", notes: "Origin: https://evil.com — check Access-Control-Allow-Origin in response\nTest with null origin\ncorsair or corsy for automated testing\nCheck credentialed CORS (Access-Control-Allow-Credentials: true)" },
      { id: "t3_8", text: "Parameter discovery on key endpoints", notes: "arjun -u https://target.com/endpoint -m GET,POST\nx8 -u https://target.com -w params.txt\nCombine with historical URLs from GAU for known parameters." },
      { id: "t3_9", text: "Authentication mechanism analysis", notes: "Map all login flows, OAuth, SSO, MFA\nTest: password reset flow, account enumeration, JWT weaknesses\nCheck for SAML misconfiguration, OAuth token leakage" },
      { id: "t3_10", text: "Business logic mapping", notes: "Document all features, roles, permissions\nIdentify: multi-step processes, state transitions, trust boundaries\nNote features with financial/data impact for priority testing." },
    ],
  },
  {
    id: "t4",
    label: "TIER 4 — AUTOMATION",
    color: "#fd79a8",
    icon: "◎",
    desc: "Continuous monitoring & pipeline",
    items: [
      { id: "t4_1", text: "Set up change monitoring (new subdomains, new endpoints)", notes: "github.com/projectdiscovery/notify for alerting\ndnsx + cron job for new subdomain detection\nrecon-pipeline or axiom for automated workflows" },
      { id: "t4_2", text: "Triage URLs with gf patterns", notes: "gf xss urls.txt | tee xss_candidates.txt\ngf sqli, redirect, rce, idor, lfi, ssrf, ssti patterns\nCombine: cat urls.txt | gf sqli | sort -u | tee sqli.txt" },
      { id: "t4_3", text: "Deduplicate and organize all findings", notes: "sort -u all_urls.txt | uro | tee clean_urls.txt\nGroup by endpoint pattern, parameter names\nRemove noise: static assets, tracking pixels, fonts" },
      { id: "t4_4", text: "Build target-specific wordlist", notes: "cewl https://target.com -m 5 -w cewl_words.txt\nExtract from all JS files, page titles, error messages\nMerge with SecLists + custom list for directory brute force" },
      { id: "t4_5", text: "Set up nuclei continuous scan", notes: "nuclei -l live_hosts.txt -t cves/ -t exposures/ -t misconfiguration/ -severity medium,high,critical -o nuclei_results.txt\nSchedule daily with new template updates." },
    ],
  },
  {
    id: "t5",
    label: "TIER 5 — STRATEGY",
    color: "#00b894",
    icon: "◬",
    desc: "Prioritization & handoff",
    items: [
      { id: "t5_1", text: "Prioritize high-value assets", notes: "Score by: auth-required endpoints, payment flows, admin panels, APIs with PII\nHigh impact = high CVSS + easy exploitation + wide reach" },
      { id: "t5_2", text: "Cross-reference findings", notes: "Map: exposed ports + tech stack + known CVEs\nCorrelate: leaked credentials + login panels\nLink: JS secrets + API endpoints discovered" },
      { id: "t5_3", text: "Attack surface visualization", notes: "Create mind map: target → subdomains → services → technologies → potential vulns\nTools: XMind, draw.io, or Obsidian canvas\nDocument trust boundaries and data flows." },
      { id: "t5_4", text: "Threat model the target", notes: "Who are realistic attackers? What assets are most valuable?\nExternal attacker vs. authenticated user vs. admin\nModel: what would a nation-state vs. script kiddie target?" },
      { id: "t5_5", text: "Create handoff package", notes: "Summary: scope, methodology, tools used, timeframe\nAttachments: all raw output files, screenshots\nFindings log: anomalies, interesting observations, dead ends worth revisiting" },
      { id: "t5_6", text: "Document anomalies and interesting observations", notes: "Never discard 'weird' behavior — document everything\nNote: rate limiting differences, response time anomalies, inconsistent error messages\nCreate 'investigate later' bucket for promising but unconfirmed leads" },
    ],
  },
];

export default function ReconChecklist() {
  const [checked, setChecked] = useState({});
  const [expanded, setExpanded] = useState({});
  const [activeTier, setActiveTier] = useState("pre");
  const [searchQuery, setSearchQuery] = useState("");
  const [time, setTime] = useState(new Date());
  const [copiedId, setCopiedId] = useState(null);
  const tickRef = useRef(null);

  useEffect(() => {
    tickRef.current = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(tickRef.current);
  }, []);

  const totalItems = TIERS.reduce((acc, t) => acc + t.items.length, 0);
  const checkedCount = Object.values(checked).filter(Boolean).length;
  const progress = Math.round((checkedCount / totalItems) * 100);

  const toggle = (id) => setChecked((p) => ({ ...p, [id]: !p[id] }));
  const toggleExpand = (id) => setExpanded((p) => ({ ...p, [id]: !p[id] }));

  const copyNotes = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const filteredTiers = searchQuery
    ? TIERS.map((t) => ({
        ...t,
        items: t.items.filter(
          (i) =>
            i.text.toLowerCase().includes(searchQuery.toLowerCase()) ||
            i.notes.toLowerCase().includes(searchQuery.toLowerCase())
        ),
      })).filter((t) => t.items.length > 0)
    : TIERS;

  const currentTier = filteredTiers.find((t) => t.id === activeTier) || filteredTiers[0];

  return (
    <div style={{
      minHeight: "100vh",
      background: "#0a0e1a",
      color: "#c9d1d9",
      fontFamily: "'JetBrains Mono', 'Fira Code', 'Cascadia Code', monospace",
      display: "flex",
      flexDirection: "column",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@300;400;500;700&family=Syne:wght@700;800&display=swap');
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: #0d1117; }
        ::-webkit-scrollbar-thumb { background: #30363d; border-radius: 2px; }
        .tier-btn { transition: all 0.15s ease; cursor: pointer; }
        .tier-btn:hover { opacity: 1 !important; }
        .item-row { transition: background 0.1s ease; }
        .item-row:hover { background: rgba(255,255,255,0.03) !important; }
        .check-box { transition: all 0.15s ease; cursor: pointer; user-select: none; }
        .check-box:hover { transform: scale(1.1); }
        .notes-text { white-space: pre-wrap; line-height: 1.6; }
        .copy-btn { transition: all 0.15s; cursor: pointer; }
        .copy-btn:hover { opacity: 1 !important; }
        .progress-fill { transition: width 0.4s ease; }
        .search-input::placeholder { color: #484f58; }
        .search-input:focus { outline: none; border-color: #64ffda !important; }
        .glow { text-shadow: 0 0 20px currentColor; }
        @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0} }
        .cursor { animation: blink 1s infinite; }
        @keyframes scanline {
          0% { transform: translateY(-100%); }
          100% { transform: translateY(100vh); }
        }
      `}</style>

      {/* Header */}
      <div style={{
        borderBottom: "1px solid #21262d",
        padding: "14px 24px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        background: "#0d1117",
        flexWrap: "wrap",
        gap: "10px",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <div style={{ display: "flex", gap: "6px" }}>
            {["#ff5f57","#febc2e","#28c840"].map(c => (
              <div key={c} style={{ width: 12, height: 12, borderRadius: "50%", background: c }} />
            ))}
          </div>
          <span style={{ color: "#484f58", fontSize: 12 }}>~/recon/checklist.sh</span>
        </div>
        <div style={{
          fontFamily: "'Syne', sans-serif",
          fontSize: 18,
          fontWeight: 800,
          color: "#64ffda",
          letterSpacing: "0.05em",
        }}>
          ◈ BUG BOUNTY RECON <span style={{ color: "#484f58", fontWeight: 700 }}>v2.0</span>
        </div>
        <div style={{ fontSize: 11, color: "#484f58", textAlign: "right" }}>
          <div>{time.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}</div>
          <div style={{ color: "#30363d" }}>{time.toLocaleTimeString()}</div>
        </div>
      </div>

      {/* Progress Bar */}
      <div style={{ background: "#0d1117", padding: "12px 24px", borderBottom: "1px solid #21262d" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: 6 }}>
          <span style={{ fontSize: 11, color: "#484f58" }}>PROGRESS</span>
          <div style={{ flex: 1, height: 4, background: "#21262d", borderRadius: 2, overflow: "hidden" }}>
            <div className="progress-fill" style={{
              height: "100%",
              width: `${progress}%`,
              background: progress === 100 ? "#00b894" : "linear-gradient(90deg, #64ffda, #a29bfe)",
              borderRadius: 2,
            }} />
          </div>
          <span style={{ fontSize: 11, color: "#64ffda", minWidth: 60, textAlign: "right" }}>
            {checkedCount}/{totalItems} <span style={{ color: "#484f58" }}>({progress}%)</span>
          </span>
        </div>
        {/* Mini tier progress dots */}
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          {TIERS.map(t => {
            const done = t.items.filter(i => checked[i.id]).length;
            const pct = t.items.length ? done / t.items.length : 0;
            return (
              <div key={t.id} style={{ display: "flex", alignItems: "center", gap: 4 }}>
                <div style={{ width: 40, height: 3, background: "#21262d", borderRadius: 2, overflow: "hidden" }}>
                  <div style={{ width: `${pct * 100}%`, height: "100%", background: t.color, borderRadius: 2 }} />
                </div>
                <span style={{ fontSize: 9, color: "#484f58" }}>{done}/{t.items.length}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div style={{ display: "flex", flex: 1, overflow: "hidden", height: "calc(100vh - 130px)" }}>

        {/* Sidebar */}
        <div style={{
          width: 220,
          minWidth: 220,
          background: "#0d1117",
          borderRight: "1px solid #21262d",
          overflowY: "auto",
          padding: "12px 0",
        }}>
          {/* Search */}
          <div style={{ padding: "0 12px 12px" }}>
            <input
              className="search-input"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="/ search..."
              style={{
                width: "100%",
                background: "#161b22",
                border: "1px solid #21262d",
                borderRadius: 4,
                padding: "6px 10px",
                color: "#c9d1d9",
                fontSize: 11,
                fontFamily: "inherit",
              }}
            />
          </div>

          {TIERS.map((t) => {
            const done = t.items.filter((i) => checked[i.id]).length;
            const isActive = activeTier === t.id;
            return (
              <div
                key={t.id}
                className="tier-btn"
                onClick={() => { setActiveTier(t.id); setSearchQuery(""); }}
                style={{
                  padding: "10px 16px",
                  cursor: "pointer",
                  background: isActive ? "#161b22" : "transparent",
                  borderLeft: `2px solid ${isActive ? t.color : "transparent"}`,
                  opacity: isActive ? 1 : 0.6,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6 }}>
                  <span style={{ color: t.color, fontSize: 12 }}>{t.icon}</span>
                  <span style={{ fontSize: 10, color: isActive ? "#c9d1d9" : "#484f58", flex: 1, fontWeight: isActive ? 700 : 400 }}>
                    {t.label.replace(/ — .*/, "")}
                  </span>
                  <span style={{
                    fontSize: 9,
                    color: done === t.items.length ? "#00b894" : "#484f58",
                    background: "#21262d",
                    padding: "1px 5px",
                    borderRadius: 3,
                  }}>
                    {done}/{t.items.length}
                  </span>
                </div>
                <div style={{ fontSize: 9, color: "#30363d", marginTop: 3, marginLeft: 18 }}>{t.label.replace(/.*— /, "")}</div>
              </div>
            );
          })}

          <div style={{ margin: "20px 12px 0", borderTop: "1px solid #21262d", paddingTop: 12 }}>
            <div
              onClick={() => { setChecked({}); }}
              style={{ fontSize: 10, color: "#484f58", cursor: "pointer", textAlign: "center", padding: "4px", borderRadius: 3 }}
              className="copy-btn"
            >
              [reset all]
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div style={{ flex: 1, overflowY: "auto", padding: "0" }}>
          {(searchQuery ? filteredTiers : [currentTier]).map((tier) => (
            <div key={tier.id}>
              {/* Tier Header */}
              <div style={{
                padding: "16px 24px 12px",
                borderBottom: "1px solid #21262d",
                background: "#0d1117",
                position: "sticky",
                top: 0,
                zIndex: 10,
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ color: tier.color, fontSize: 20 }} className="glow">{tier.icon}</span>
                  <div>
                    <div style={{ fontFamily: "'Syne', sans-serif", fontWeight: 800, fontSize: 15, color: tier.color, letterSpacing: "0.05em" }}>
                      {tier.label}
                    </div>
                    <div style={{ fontSize: 10, color: "#484f58", marginTop: 1 }}>{tier.desc}</div>
                  </div>
                  <div style={{ marginLeft: "auto", fontSize: 10, color: "#484f58" }}>
                    {tier.items.filter(i => checked[i.id]).length} / {tier.items.length} completed
                  </div>
                </div>
              </div>

              {/* Items */}
              {tier.items.map((item, idx) => {
                const isDone = checked[item.id];
                const isOpen = expanded[item.id];
                return (
                  <div key={item.id} className="item-row" style={{
                    borderBottom: "1px solid #161b22",
                    background: isDone ? "rgba(100,255,218,0.02)" : "transparent",
                  }}>
                    <div style={{
                      display: "flex",
                      alignItems: "flex-start",
                      padding: "12px 24px",
                      gap: 14,
                      cursor: "pointer",
                    }} onClick={() => toggle(item.id)}>
                      {/* Index */}
                      <span style={{ fontSize: 10, color: "#30363d", minWidth: 20, marginTop: 2 }}>
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      {/* Checkbox */}
                      <div className="check-box" style={{
                        width: 16, height: 16, marginTop: 2,
                        border: `1.5px solid ${isDone ? tier.color : "#30363d"}`,
                        borderRadius: 3,
                        background: isDone ? tier.color : "transparent",
                        display: "flex", alignItems: "center", justifyContent: "center",
                        flexShrink: 0,
                      }}>
                        {isDone && <span style={{ color: "#0a0e1a", fontSize: 10, fontWeight: 900 }}>✓</span>}
                      </div>
                      {/* Text */}
                      <div style={{ flex: 1 }}>
                        <span style={{
                          fontSize: 12,
                          color: isDone ? "#484f58" : "#c9d1d9",
                          textDecoration: isDone ? "line-through" : "none",
                          lineHeight: 1.5,
                        }}>
                          {item.text}
                        </span>
                      </div>
                      {/* Expand */}
                      <div
                        onClick={(e) => { e.stopPropagation(); toggleExpand(item.id); }}
                        style={{
                          fontSize: 10,
                          color: isOpen ? tier.color : "#30363d",
                          padding: "2px 6px",
                          border: `1px solid ${isOpen ? tier.color : "#21262d"}`,
                          borderRadius: 3,
                          cursor: "pointer",
                          flexShrink: 0,
                          marginTop: 1,
                        }}
                        className="copy-btn"
                      >
                        {isOpen ? "▲" : "▼"}
                      </div>
                    </div>

                    {/* Notes drawer */}
                    {isOpen && (
                      <div style={{
                        margin: "0 24px 12px 56px",
                        background: "#0d1117",
                        border: `1px solid ${tier.color}33`,
                        borderRadius: 4,
                        padding: "12px 14px",
                      }}>
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                          <span style={{ fontSize: 9, color: tier.color, letterSpacing: "0.1em" }}>// NOTES & COMMANDS</span>
                          <span
                            className="copy-btn"
                            onClick={() => copyNotes(item.notes, item.id)}
                            style={{ fontSize: 9, color: copiedId === item.id ? "#00b894" : "#484f58", cursor: "pointer", opacity: 0.7 }}
                          >
                            {copiedId === item.id ? "✓ copied" : "[copy]"}
                          </span>
                        </div>
                        <div className="notes-text" style={{
                          fontSize: 11,
                          color: "#8b949e",
                          fontFamily: "inherit",
                        }}>
                          {item.notes}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Footer */}
      <div style={{
        borderTop: "1px solid #21262d",
        background: "#0d1117",
        padding: "6px 24px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        fontSize: 10,
        color: "#30363d",
      }}>
        <span>click item to check · click ▼ for notes/commands</span>
        <span style={{ color: "#484f58" }}>
          {checkedCount === totalItems ? <span style={{ color: "#00b894" }}>◈ RECON COMPLETE</span> : `${totalItems - checkedCount} remaining`}
          <span className="cursor" style={{ marginLeft: 4 }}>_</span>
        </span>
      </div>
    </div>
  );
}
