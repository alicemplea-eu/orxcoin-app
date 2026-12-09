/* ================================================================
   ORXcoin ($ORX) - Interactive Protocol Hub (Whitepaper/Roadmap/Tokenomics)
   ================================================================ */
(function () {
  const DOCS_CONTENT = {
    whitepaper: `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
        <h2 style="color:#f6d365;margin:0;font-size:19px;">ORXcoin Protocol Whitepaper</h2>
        <button onclick="ORX_DOCS.close()" style="background:rgba(255,255,255,0.1);border:none;color:#fff;width:32px;height:32px;border-radius:50%;font-weight:bold;">✕</button>
      </div>
      <div style="background:rgba(212,175,55,0.1);border:1px solid rgba(212,175,55,0.3);border-radius:14px;padding:12px;margin-bottom:12px;">
        <strong style="color:#f6d365;display:block;margin-bottom:4px;">1. Sovereign Community Asset on TON</strong>
        <p style="color:#cbd5e1;font-size:13px;margin:0;line-height:1.5;">ORXcoin ($ORX) is a fixed-supply digital utility asset engineered on The Open Network (TON) with a strict hard cap of 99,000,000 tokens.</p>
      </div>
      <div style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:14px;padding:12px;margin-bottom:12px;">
        <strong style="color:#38bdf8;display:block;margin-bottom:4px;">2. Anti-Sybil & Fair Proof-of-Activity</strong>
        <p style="color:#cbd5e1;font-size:13px;margin:0;line-height:1.5;">Protected by Cloudflare Turnstile, wallet-gated mining, and on-chain TON verification (0.05 TON). Unverified bot balances are permanently burned before listing to protect real holders.</p>
      </div>
      <div style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:14px;padding:12px;">
        <strong style="color:#34d399;display:block;margin-bottom:4px;">3. Free Market Valuation</strong>
        <p style="color:#cbd5e1;font-size:13px;margin:0;line-height:1.5;">Zero financial investment is required to mine. Post-listing market price is determined purely by free-market supply and demand across DEX and Tier-1 CEX venues.</p>
      </div>
    `,
    roadmap: `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
        <h2 style="color:#f6d365;margin:0;font-size:19px;">Strategic Roadmap</h2>
        <button onclick="ORX_DOCS.close()" style="background:rgba(255,255,255,0.1);border:none;color:#fff;width:32px;height:32px;border-radius:50%;font-weight:bold;">✕</button>
      </div>
      <div style="border-left:2px solid #d4af37;padding-left:14px;margin-left:6px;display:flex;flex-direction:column;gap:14px;">
        <div>
          <span style="background:#10b981;color:#052e16;font-size:11px;font-weight:800;padding:3px 8px;border-radius:999px;">PHASE 1 • ACTIVE</span>
          <h4 style="color:#f8fafc;margin:6px 0 4px 0;">Genesis Mining & Security Gate</h4>
          <p style="color:#94a3b8;font-size:12.5px;margin:0;">Wallet-gated 8h mining sessions, Cloudflare Anti-Bot shield, and dual-tier referral network.</p>
        </div>
        <div>
          <span style="background:#f59e0b;color:#451a03;font-size:11px;font-weight:800;padding:3px 8px;border-radius:999px;">PHASE 2 • IN PROGRESS</span>
          <h4 style="color:#f8fafc;margin:6px 0 4px 0;">TON Citizen Verification (0.05 TON)</h4>
          <p style="color:#94a3b8;font-size:12.5px;margin:0;">On-chain identity verification, pending referral unlocks, and Ambassador tier expansion.</p>
        </div>
        <div>
          <span style="background:rgba(148,163,184,0.2);color:#cbd5e1;font-size:11px;font-weight:800;padding:3px 8px;border-radius:999px;">PHASE 3 • UPCOMING</span>
          <h4 style="color:#f8fafc;margin:6px 0 4px 0;">Sybil Burn, Jetton Mint & Exchange Listing</h4>
          <p style="color:#94a3b8;font-size:12.5px;margin:0;">Permanent burn of unverified balances, Jetton smart contract deployment, and DEX/CEX liquidity launch.</p>
        </div>
      </div>
    `
    ,
    tokenomics: `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
        <h2 style="color:#f6d365;margin:0;font-size:19px;">Tokenomics • 99M Cap</h2>
        <button onclick="ORX_DOCS.close()" style="background:rgba(255,255,255,0.1);border:none;color:#fff;width:32px;height:32px;border-radius:50%;font-weight:bold;">✕</button>
      </div>
      <div style="display:flex;align-items:center;gap:16px;background:rgba(15,23,42,0.8);border:1px solid rgba(212,175,55,0.3);border-radius:16px;padding:14px;margin-bottom:14px;">
        <div style="width:92px;height:92px;border-radius:50%;background:conic-gradient(#d4af37 0% 70%, #38bdf8 70% 85%, #10b981 85% 95%, #a855f7 95% 100%);display:flex;align-items:center;justify-content:center;flex-shrink:0;">
          <div style="width:58px;height:58px;border-radius:50%;background:#0f172a;display:flex;align-items:center;justify-content:center;color:#f6d365;font-weight:800;font-size:12px;">99M</div>
        </div>
        <div style="font-size:12px;color:#e2e8f0;line-height:1.7;">
          <div><span style="color:#d4af37;">●</span> <b>70%</b> Community Mining (69.3M)</div>
          <div><span style="color:#38bdf8;">●</span> <b>15%</b> Exchange Liquidity (14.85M)</div>
          <div><span style="color:#10b981;">●</span> <b>10%</b> Referral Rewards (9.9M)</div>
          <div><span style="color:#a855f7;">●</span> <b>5%</b> Core Team Vesting (4.95M)</div>
        </div>
      </div>
      <div style="background:rgba(212,175,55,0.08);border:1px dashed rgba(212,175,55,0.4);border-radius:12px;padding:11px;font-size:12px;color:#cbd5e1;">
        <strong style="color:#f6d365;">TON Jetton Contract:</strong> Deploying prior to Phase 3 Claim & DEX Listing.
      </div>
    `
  };
  window.ORX_DOCS = {
    open: function (section) {
      let drawer = document.getElementById("orx-protocol-drawer");
      if (!drawer) {
        drawer = document.createElement("div");
        drawer.id = "orx-protocol-drawer";
        drawer.innerHTML = '<div class="protocol-sheet" id="orx-protocol-sheet"></div>';
        drawer.addEventListener("click", function (e) {
          if (e.target === drawer) window.ORX_DOCS.close();
        });
        document.body.appendChild(drawer);
      }
      const sheet = document.getElementById("orx-protocol-sheet");
      if (sheet && DOCS_CONTENT[section]) {
        sheet.innerHTML = DOCS_CONTENT[section];
        drawer.style.display = "flex";
      }
    },
    close: function () {
      const drawer = document.getElementById("orx-protocol-drawer");
      if (drawer) drawer.style.display = "none";
    }
  };
})();
