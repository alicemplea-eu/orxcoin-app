const SUPABASE_URL = "https://" + "ijsempvvoalvngmutjzf" + ".supabase.co";
const SUPABASE_KEY = "sb_publishable_g1Feitn3rMMaf1tDLB4RTA_HU5Q4pNQ";
const TREASURY_WALLET = "UQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAJKZ";

async function dbRequest(endpoint, method = "GET", body = null) {
    const headers = {
        "apikey": SUPABASE_KEY,
        "Authorization": "Bearer " + SUPABASE_KEY,
        "Content-Type": "application/json",
        "Prefer": "return=representation"
    };
    const options = { method, headers };
    if (body) options.body = JSON.stringify(body);
    try {
        const res = await fetch(SUPABASE_URL + "/rest/v1/" + endpoint, options);
        return await res.json();
    } catch (e) {
        return null;
    }
}

async function logUserAction(tgId, actionType, amount) {
    await dbRequest("user_logs", "POST", {
        tg_id: String(tgId),
        action_type: actionType,
        amount: amount
    });
}
