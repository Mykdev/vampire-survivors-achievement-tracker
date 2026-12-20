'use strict';

// Treat saved pages as untrusted text. Do not parse a live document or run scripts.
const SteamImport = (() => {
  const numeric = /^\d{17}$/;
  function profileId(value) {
    const input = value.trim().replace(/\/+$/, '');
    const link = input.match(/^(?:https?:\/\/)?(?:www\.)?steamcommunity\.com\/(id|profiles)\/([a-z0-9_-]{1,64})(?:[/?#].*)?$/i);
    if (link && (link[1].toLowerCase() !== 'profiles' || numeric.test(link[2]))) return link[2];
    if (/^[a-z0-9_-]{1,64}$/i.test(input)) return input;
    throw Error('Enter the custom ID from your Steam URL, a SteamID64 or a Steam Community profile link.');
  }

  function pageUrl(value) {
    const id = profileId(value);
    return 'https://steamcommunity.com/' + (numeric.test(id) ? 'profiles/' : 'id/') +
      id + '/achievements/1794680?l=english';
  }

  function readPage(html, goals) {
    for (const match of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script\s*>/gi)) {
      if (!match[1].includes('queryData')) continue;
      let queries;
      try {
        const raw = JSON.parse(match[1])?.renderContext?.queryData;
        queries = (typeof raw === 'string' ? JSON.parse(raw) : raw)?.queries;
      } catch { continue; }
      if (!Array.isArray(queries)) continue;
      const records = queries.map(q => q?.state?.data).filter(Boolean);
      const progress = records.find(r => r.appid === 1794680 && typeof r.steamid === 'string' &&
        numeric.test(r.steamid) && r.achievements && typeof r.achievements === 'object' && !Array.isArray(r.achievements));
      if (!progress) continue;
      const sid = progress.steamid;
      const name = records.find(r => r.public_data?.steamid === sid)?.public_data?.persona_name;
      const done = {};
      for (const goal of goals) {
        const item = progress.achievements[goal.id];
        if (item?.unlocked === true || item?.unlocked === 1) {
          done[goal.id] = Number.isSafeInteger(item.unlock_time) && item.unlock_time > 0 ? item.unlock_time : 1;
        }
      }
      return {sid, name: typeof name === 'string' && name ? name.slice(0, 80) : sid,
              done, at: Math.floor(Date.now()/1000), user: sid};
    }
    throw Error('No Vampire Survivors progress found. Open your Steam achievements, save as Webpage, HTML Only and try again. The global stats page has no profile data.');
  }

  return {profileId, pageUrl, readPage};
})();
if (typeof module !== 'undefined') module.exports = SteamImport;
