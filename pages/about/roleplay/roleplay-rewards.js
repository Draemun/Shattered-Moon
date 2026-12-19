async function roleplayRewardsPage() {
  const content = await loadMd('content/about/roleplay/roleplay-rewards.md')
  return `<div class="container"><div class="arc-back"><a href="#roleplay" onclick="setActive('roleplay')">← Back to Roleplay</a></div><section class="lore-content-section">${content}</section></div>`
}
