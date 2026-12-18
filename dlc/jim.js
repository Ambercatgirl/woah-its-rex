const baitRarities = {
	common: {chance: 0.55, boost: 1.5, color: "#FFFFFF", baits: ["black_brown_hair", "blonde_hair", "blue_purple_magenta_hair"]},
	uncommon: {chance: 0.25, boost: 2, color: "#21FF2A", baits: ["pink_hair", "red_orange_hair", "white_silver_hair"]},
	rare: {chance: 0.12, boost: 3, color: "#459BFF", baits: ["green_hair", "hat"]},
	epic: {chance: 0.05, boost: 5, color: "#A335EE", baits: ["rei_knows"]},
	legendary: {chance: 0.025, boost: 7, color: "#FFA216", baits: ["male"]},
	mythic: {chance: 0.005, boost: 10, color: "#FF55FF", baits: ["unfound"]},
}
const baitTypes = Object.values(baitRarities).flatMap(rarity => rarity.baits)
function rollBait(){
	if(Math.random() >= rodPerk("bait found") * shopBoost("bait found") / (100000 - 10000 * player.skills[12])) return
	let roll = Math.random()
	const rarity = Object.values(baitRarities).find(rarity => (roll -= rarity.chance) < 0) ?? baitRarities.mythic
	let amount = Math.random() < 0.1 * player.skills[10] ? 2 : 1
	const today = new Date().toDateString()
	if(player.skills[14] >= 2 && player.darkPatternsFoundDay !== today){
		amount *= 100
		player.darkPatternsFoundDay = today
	}
	const bait = rarity.baits[Math.floor(Math.random() * rarity.baits.length)]
	player.bait[bait] += amount
	if(bait === player.activeBait) createGenerationProbabilities()
}
function baitBoost(fumo){
	const bait = player.activeBait
	if(!bait || !player.bait[bait]) return 1
	const targeted = bait === "unfound" ? player.fumos[fumo.name][fumoStats.found] === 0 : fumo.tags.includes(bait)
	if(!targeted) return 1
	return Object.values(baitRarities).find(rarity => rarity.baits.includes(bait)).boost * rodPerk("bait boost")
}
function useBait(fumo, amount=1){
	if(baitBoost(fumo) <= 1) return
	let keepChance = 0.05 * player.skills[7]
	keepChance *= 1.05 ** player.skills[8]
	keepChance **= 1 / 1.01 ** player.skills[9]
	const used = amount === 1 ? (Math.random() < keepChance ? 0 : 1) : Math.min(player.bait[player.activeBait], Math.round(amount * (1 - keepChance)))
	if(!used) return
	player.bait[player.activeBait] -= used
	if(player.bait[player.activeBait] === 0) createGenerationProbabilities()
}

let jim = {
	startedTrying: -1,
	opened: false,
	spawnJimNOW: false,
	spawnTimeout: 1000,
	fumodexOpen: false,
}

function setupJim(){
	setupSkillTree()
	tempSkills.ctx = get("skill-tree-lines").getContext("2d")
    getFishingPower(true)
    getFishingFortune(true)
    decideOnWhatJimShouldLookLike()
	applyRodTier()
	get("jimPhoneButton").style.display = player.skills[21] ? "flex" : "none"
}

function spawnJim(){
	if (jim.startedTrying === -1) return jim.spawnJimNOW = false
	if (Date.now() - jim.startedTrying > jim.spawnTimeout) jim.spawnJimNOW = true
	else jim.spawnJimNOW = false
	
	if(jim.spawnJimNOW){
		stopMining()
		jimOpen()
	}
	return jim.spawnJimNOW
}
function tryingJim(stop=false){
	if (stop) jim.startedTrying = -1
	else if (jim.startedTrying === -1) jim.startedTrying = Date.now()
}

function jimSay(jimsWisdom){
	get("jim-speech-bubble").innerHTML = jimsWisdom
	get("jim-sayings-bubble-container").style.visibility = "visible"
}
function jimOpen(){
	//johnRefresh()
	get("jim-window-main").style.display="flex"
	get("jim-portrait").style.animationName="john-swim-up"
	get("jim-name").style.animationName="john-name-up"
	setTimeout(()=>playSound("Johnical"), 1000)
	jim.opened = true
	if(!player.jim.spokeWith) {
		jimSay("hi im JIM im sure you've heard about me im a brother of john, and i like TTO fish")
		player.jim.spokeWith = true
	}
}
function jimClose(){
	get("jim-window-main").style.display="none"
	get("jim-portrait").style.animationName=""
	get("jim-name").style.animationName=""
}

function jimHelpMe() {
	const helpOptions = get("jim-help-options")
	const helpTopics = {
		fumodex: "the fumodex keeps track of every fumo youve found, split into music, gacha, and touhou. the circle above a fumo shows its level, which increases when you collect it",
		skills: "the skill tree has upgrades, you unlock more skills once you hit levels on the skills before them (they cost fumos)",
		paths: "personally i wouldnt touch that 😨😨😨 but it lets you switch between which fumo path (music, touhou, gacha) you can get, you can increase active paths with the skill tree",
		stats: "theres many stats for finding fumos out in the wild, we have: fumo fortune (+1% chance for double drops, at 100 its +1% for triple, and so on), fumo power (its just luck), fumo speed (its just speed), and higher tier rods give you extra stats",
		shop: "my lovely small buisness where you can sell me your fumos and bait for cash 💰💰💰 and then spend ALL of it on bait (1000 of each a day) and better fishing rods (you need a skill first) everything is final no refunds 🤑🤑🤑🤑🤑🤑",
		bait: "bait makes some fumos way easier to catch pick one in the inventory tab (in my shop) and every fumo that matches it (like blonde hair) gets boosed, if the bait you have is rarer you get a BIGGER boost (1.5x for common up to 10x for mythic), it get used up when you spawn something, unfound bait goes after fumos you have never seen 👀👀👀👀👀👀👀👀 you can find bait by BUYING IT from me 😇😇😇😇😇 (or by fishing)"
	}
	if (player.skills[28]) helpTopics.house = () => player.john.houseBought ? "thank you for paying my retirement plan ten-fold 😱😱🐈🐈🥳🥳😱🥳🥳🥳🐈🤣🤣🤣" : "ive finally got my AWESOME revenge on john by MAKING him and all of his FRIENDS homeless 🥳🥳🥳🤣🤣🥳🤣🤣🤣 i sure hope NO one buys it from the shop 👀👀👀👀👀👀👀👀"

	if (helpOptions.style.display === "flex") {
		helpOptions.style.display = "none"
		return
	}

	helpOptions.textContent = ""
	for (const [topic, answer] of Object.entries(helpTopics)) {
		const button = document.createElement("button")
		button.textContent = topic === "skillTree" ? "ask about the skill tree" : `ask about ${topic}`
		button.onclick = () => jimSay(typeof answer === "function" ? answer() : answer)
		helpOptions.append(button)
	}
	helpOptions.style.display = "flex"
	jimSay("what do you want to know about? click one of these buttons")
}
function flipFumoCard(card){
	card.classList.contains("flipped") ? card.classList.remove("flipped") : card.classList.add("flipped")
}
function openFumodex(tab=null){
	if (!this.tab){
		this.tab = "music"
	}
	if (tab!==null){
		this.tab = tab
	}

	const card = get("fumo-card-copy")
	get("fumo-card-container").textContent=""
	for (const fumo of fumos.byType[this.tab]){
		let thisCard = card.cloneNode(true)
		thisCard.removeAttribute("id")
		const fumoName = fumo.name.replace(/_/g, " ")
		const fumoLevel = player.fumos[fumo.name][fumoStats.level]
		const layerOres = [...new Set(fumo.layer.map(layer => layerDictionary[layer].layerMat))]
		const fumoLocation ="found in "+ layerOres.map(ore => oreList[ore].hasImage ? `<img src="${oreList[ore].src}">` : ore).join(" and ")
		for (const name of thisCard.getElementsByClassName("fumo-name")) name.textContent = fumoName
		for (const level of thisCard.getElementsByClassName("fumo-level")) level.textContent = fumoLevel
		thisCard.getElementsByClassName("fumo-image")[0].src = `media/fumo_fishing/${this.tab}/${fumo.name}.webp`
		for (const location of thisCard.getElementsByClassName("fumo-location")) location.innerHTML = fumoLocation
		thisCard.getElementsByClassName("fumo-tier")[0].textContent = "Tier "+fumo.tier
		thisCard.getElementsByClassName("fumo-rarity")[0].textContent = "one in "+formatNumber(fumo.getBaseRarity())

		thisCard.getElementsByClassName("fumo-xp-bar")[0].firstElementChild.style.width = Math.min(1, fumo.levelProgress())*100+"%"
		thisCard.onclick = ()=>{flipFumoCard(thisCard)}
		get("fumo-card-container").append(thisCard)
	}
	get("fumodex").style.display="block"
	jim.fumodexOpen = true
}

function closeFumodex(){
	get("fumodex").style.display="none"
	jim.fumodexOpen = false
	const missing = [!player.skills[13] && "my hat", !player.skills[25] && "my polo ball"].filter(Boolean)
	if(missing.length) jimSay(`by the way have you seen ${missing.join(" and ")} ${missing.length > 1 ? "they" : "it"} got stolen recently`)
}

function openSkillTree(){
	for(const skill of skillList) skill.update()
	updateSkillTreeLines()
	get("skill-tree-window").style.display = "block"
}
function closeSkillTree(){
	get("skill-tree-window").style.display = "none"
}
function openPathSelect(open=true){
	get("path-container").textContent = ""
	if (open) {
		let row = document.createElement("tr")
		for(let i=0; i<3; i++){
			let toggle = document.createElement("td")
			toggle.class = "fumo-path-toggle"
			toggle.innerText = player.activePath[i] ? "Disable":"Enable"
			toggle.onclick = ()=>{toggleFumoPath(i)}
			row.append(toggle)
		}
		get("path-container").append(row)
		row = document.createElement("tr")
		function countFumos(path){
			let x=0
			fumos.byType[path].forEach(fumo => {
				x += player.fumos[fumo.name][fumoStats.found]
			})
			return x
		}
		for(let i=0; i<3; i++){
			let desc = document.createElement("td")
			desc.innerHTML = `
			<div>${fumos.pathNames[i]} path</div>
			<div>total fumos found on this path: ${countFumos(fumos.pathNames[i])}</div>
			<div class="fumo-path-${player.activePath[i]?'enabled">ON':'disabled">OFF'}</div>
			`
			
			row.append(desc)
		}
		get("path-container").append(row)
		get("fumo-path-select").style.display = "block"
		return
	}
	get("fumo-path-select").style.display = "none"
}
function toggleFumoPath(path){
	let maxPaths = 1 + player.skills[13] + player.skills[25]

	if(player.activePath[path] === 1){
		player.activePath[path] = 0
	}
	else{
		if(player.activePath.filter(Boolean).length < maxPaths){
			player.activePath[path] = 1
		}
	}
	openPathSelect()
	createGenerationProbabilities();
}

function decideOnWhatJimShouldLookLike(){
	let sprite = ""
	if(player.skills[13] && player.skills[25]) sprite = "joyful_jim"
	else if(player.skills[13]) sprite = "hatful_jim"
	else if(player.skills[25]) sprite = "ballful_jim"
	else if(johnRewarded("water_polo_ball")) sprite = "balless_jim"
	else if(johnRewarded("hat")) sprite = "ballful_jim"
	else sprite = "joyful_jim"
	sprite = `media/john/${sprite}.svg`
	oreList['🤽'].src = sprite
	document.documentElement.style.setProperty("--jim-sprite", `url("${sprite}")`)
}

const baitPrices = {common: 200, uncommon: 400, rare: 1000, epic: 3000, legendary: 8000, mythic: 40000}
function baitRarityOf(bait){
	return Object.keys(baitRarities).find(rarity => baitRarities[rarity].baits.includes(bait))
}
function baitBuyPrice(bait){
	return Math.round(baitPrices[baitRarityOf(bait)] * 0.9 ** player.skills[15])
}
function baitSellPrice(bait){
	return Math.round(baitPrices[baitRarityOf(bait)] * 0.2)
}
function fumoSellPrice(fumo){
	return Math.round(10 * 6.3 ** (fumo.tier - 1))
}
function shopNewDay(){
	const today = new Date().toDateString()
	if(player.shop.day === today) return
	player.shop.day = today
	player.shop.bought = {}
}
function baitStockLeft(bait){
	shopNewDay()
	return 1000 * 2 ** player.skills[5] - (player.shop.bought[bait] ?? 0)
}
function buyBait(bait, amount){
	amount = Math.min(amount, baitStockLeft(bait), Math.floor(player.shop.cash / baitBuyPrice(bait)))
	if(amount <= 0) return
	player.shop.cash -= amount * baitBuyPrice(bait)
	player.shop.bought[bait] = (player.shop.bought[bait] ?? 0) + amount
	let received = amount
	if(player.skills[11]) for(let i = 0; i < amount; i++) if(Math.random() < 0.1 * player.skills[10] * player.skills[11] / 3) received++
	const today = new Date().toDateString()
	if(player.skills[14] >= 1 && player.shop.darkPatternsBoughtDay !== today){
		received *= 100
		player.shop.darkPatternsBoughtDay = today
	}
	player.bait[bait] += received
	if(bait === player.activeBait) createGenerationProbabilities()
}
function sellBait(bait, amount){
	amount = Math.min(amount, player.bait[bait])
	if(amount <= 0) return
	player.bait[bait] -= amount
	player.shop.cash += amount * baitSellPrice(bait)
	if(bait === player.activeBait && player.bait[bait] === 0) createGenerationProbabilities()
}
function sellFumo(name, amount){
	amount = Math.min(amount, player.fumos[name][fumoStats.owned])
	if(amount <= 0) return
	player.fumos[name][fumoStats.owned] -= amount
	player.shop.cash += amount * fumoSellPrice(fumos.byName[name])
}
const rodTiers = [
	{name: "brown", price: 0, perk: "", gradient: "linear-gradient(to right, #5c3a1e, #c08a4f, #5c3a1e)"},
	{name: "green", price: 500e3, perk: "1.5x fumo fortune", gradient: "linear-gradient(to right, #1f7a1f, #6fdc6f, #1f7a1f)"},
	{name: "red", price: 3e6, perk: "2x fumo power", gradient: "linear-gradient(to right, #8b0000, #ff4d4d, #8b0000)"},
	{name: "silver", price: 1e9, perk: "1.5x speed while fishing", gradient: "linear-gradient(to right, #8a8a8a, #f0f0f0, #8a8a8a)"},
	{name: "gold", price: 10e9, perk: "find bait 2x as often", gradient: "linear-gradient(to right, #b8860b, #ffd700, #b8860b)"},
	{name: "diamond", price: 50e9, perk: "1.5x bait boost", gradient: "linear-gradient(to right, #4fd1ff, #e0fbff, #4fd1ff)"},
	{name: "pastel rainbow", price: 20e12, perk: "25% chance to also catch a different fumo of the same tier", gradient: "linear-gradient(to right, #ffb3ba, #ffdfba, #ffffba, #baffc9, #bae1ff, #e0baff)"},
]
function rodTier(){
	return player.upgrades2.fishing_rod.level
}
const rodPerks = {
	"fumo fortune": {unlockTier: 1, base: 1.5, perTier: 0.25},
	"fumo power": {unlockTier: 2, base: 2, perTier: 0.5},
	"speed while fishing": {unlockTier: 3, base: 1.5, perTier: 0.25},
	"bait found": {unlockTier: 4, base: 2, perTier: 0.5},
	"bait boost": {unlockTier: 5, base: 1.5, perTier: 0.25},
}
function rodPerk(name){
	const perk = rodPerks[name]
	return rodTier() < perk.unlockTier ? 1 : perk.base + perk.perTier * (rodTier() - perk.unlockTier)
}
function rodDescription(){
	const perks = Object.keys(rodPerks).filter(name => rodPerk(name) > 1).map(name => `${rodPerk(name)}x ${name}`)
	if(rodTier() >= 6) perks.push("25% chance to also catch a different fumo of the same tier")
	return `Tier ${rodTier()} rod. ${perks.length ? perks.join(", ") : "No perks yet!!!!!!! you can buy a better rod in jim's shop after having unlocked it"}`
}
function rodTierUnlocked(tier){
	return tier === 6 ? player.skills[18] >= 1 : player.skills[16] >= tier
}
function buyRod(){
	const next = rodTier() + 1
	if(!rodTiers[next] || !rodTierUnlocked(next) || player.shop.cash < rodTiers[next].price) return
	player.shop.cash -= rodTiers[next].price
	player.upgrades2.fishing_rod.level = next
	getFishingPower(true)
	getFishingFortune(true)
	createGenerationProbabilities()
	if(player.stats.currentPickaxe === "fishing_pole") updateSpeed()
	applyRodTier()
}
function applyRodTier(){
	const gradient = rodTiers[rodTier()].gradient
	pickaxeStats["fishing_pole"].src = `<img class="mineImage" src="media/fishingrodtier${rodTier()}.png"></img>`
	buttonGradients["fishing_poleCraft"].gradient = gradient
	buttonGradients["fishing_poleCraft"].applied = false
	get("fishing_pole").children[0].style.background = gradient
	get("fishing_pole").children[0].style.webkitBackgroundClip = "text"
	get("fishing_pole").children[0].style.backgroundClip = "text"
}
const dailyItems = {
	"fumo textbook": {image: "fumo_textbook", boost: "fumo xp", amount: 2, price: 300e3},
	"fumo magnet": {image: "fumo_magnet", boost: "fumo power", amount: 2, price: 300e3},
	"fumo clover": {image: "fumo_clover", boost: "fumo fortune", amount: 2, price: 300e3},
	"fumo energy drink": {image: "fumo_energy_drink", boost: "speed while fishing", amount: 1.5, price: 200e3},
	"bait map": {image: "bait_map", boost: "bait found", amount: 3, price: 150e3},
}
const dailyItemDuration = 30 * 60 * 1000
const dailyItemsPerDay = 3
const goldenFumo = {image: "golden_fumo", price: 50e12, chance: 1/75, xp: 1.5}
function shopToday(){
	return new Date().toISOString().slice(0, 10)
}
function shopSeed(salt){
	let hash = 2166136261
	for(const char of shopToday() + salt) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619)
	return (hash >>> 0) / 2 ** 32
}
function todaysItems(){
	return Object.keys(dailyItems).sort((a, b) => shopSeed(a) - shopSeed(b)).slice(0, dailyItemsPerDay)
}
function goldenFumoToday(){
	return shopSeed("golden fumo") < goldenFumo.chance
}
function shopBoost(boost){
	let multi = boost === "fumo xp" && player.shop.goldenFumo ? goldenFumo.xp : 1
	for(const [name, item] of Object.entries(dailyItems)) if(item.boost === boost && (player.shop.active[name] ?? 0) > Date.now()) multi *= item.amount
	return multi
}
function shopBoostsChanged(){
	getFishingPower(true)
	getFishingFortune(true)
	updateAllLayers()
	player.displayStatistics.luck = Math.floor(verifiedOres.getCurrentLuck())
	updateSpeed()
}
function buyDailyItem(name){
	if(!todaysItems().includes(name) || player.shop.itemsBought[name] === shopToday() || player.shop.cash < dailyItems[name].price) return
	player.shop.cash -= dailyItems[name].price
	player.shop.itemsBought[name] = shopToday()
	player.shop.items[name] = (player.shop.items[name] ?? 0) + 1
}
function useDailyItem(name){
	if(!(player.shop.items[name] > 0)) return
	player.shop.items[name]--
	player.shop.active[name] = Math.max(Date.now(), player.shop.active[name] ?? 0) + dailyItemDuration
	shopBoostsChanged()
}
function checkShopBoosts(){
	let changed = false
	for(const name in player.shop.active) if(player.shop.active[name] <= Date.now()){
		delete player.shop.active[name]
		changed = true
	}
	if(changed) shopBoostsChanged()
}
function buyGoldenFumo(){
	if(!goldenFumoToday() || player.shop.goldenFumo || player.shop.cash < goldenFumo.price) return
	player.shop.cash -= goldenFumo.price
	player.shop.goldenFumo = true
	shopBoostsChanged()
}
const housePrice = 2.5e15
const aviationPrice = 5e15
function buyAviation(){
	if(!player.john.houseBought || player.pickaxes["pickaxe_of_aviation"] || player.shop.cash < aviationPrice) return
	player.shop.cash -= aviationPrice
	player.pickaxes["pickaxe_of_aviation"] = true
}
function buyHouse(){
	if(!player.skills[28] || player.john.houseBought || player.shop.cash < housePrice) return
	player.shop.cash -= housePrice
	player.john.houseBought = true
	openShop(true)
	jimSay("i regret to inform you that you have now committed several felonies such as posession of stolen goods and posession of stolen property<br><b>TO BE CONTINUED in jane dlc ENDGAME<b>")
}
function shopCard(image, text, color, buttons){
	const card = get("shop-card-copy").cloneNode(true)
	card.removeAttribute("id")
	card.style.borderColor = color
	card.innerHTML = `${image ? `<img src="${image}">` : ""}<div>${text}</div>`
	for(const [label, action] of buttons){
		const button = document.createElement("button")
		button.textContent = label
		button.onclick = action
		card.append(button)
	}
	return card
}

function openShop(close=false){
	if(close){
		get("shop-window").style.display = "none"
		return
	}
	if(!player.skills[0]) return jimSay("my shop is currently closed come back later !!! we will sell lots of goods such as bait and fishing rods")
	get("shop-window").style.display = "flex"
	shopSwitchTab(get("shop-tab-select").children[0], "buy")
}
function shopSwitchTab(button, tab){
	get("shop-tab-select").getElementsByClassName("active-shop-tab")[0].classList.remove("active-shop-tab")
	button.classList.add("active-shop-tab")
	const container = get("shop-tab-container")
	container.querySelectorAll(".shop-card:not(#shop-card-copy)").forEach(card => card.remove())
	get("shop-description-container").textContent = `💰💵💸 ${formatNumber(player.shop.cash)} cash 💸💵💰`
	const refresh = () => shopSwitchTab(button, tab)
	if(tab === "buy"){
		if(player.john.houseBought && !player.pickaxes["pickaxe_of_aviation"]) container.append(shopCard("", `⛏️<br>pickaxe of aviation<br>better than the pickaxe of flight<br>${formatNumber(aviationPrice)} cash`, "#87ceeb", [["buy", () => {buyAviation(); refresh()}]]))
		if(player.skills[28] && !player.john.houseBought) container.append(shopCard("media/johnsHouseImage.webp", `john's stolen house<br>${formatNumber(housePrice)} cash`, "#ffd700", [["buy", () => {buyHouse(); refresh()}]]))
		if(goldenFumoToday() && !player.shop.goldenFumo) container.append(shopCard(`media/fumo_fishing/shop/${goldenFumo.image}.webp`, `golden fumo<br>${goldenFumo.xp}x fumo xp FOREVER<br>only here today!!<br>${formatNumber(goldenFumo.price)} cash`, "#ffd700", [["buy", () => {buyGoldenFumo(); refresh()}]]))
		for(const name of todaysItems()){
			const item = dailyItems[name]
			const soldOut = player.shop.itemsBought[name] === shopToday()
			container.append(shopCard(`media/fumo_fishing/shop/${item.image}.webp`, `${name}<br>${item.amount}x ${item.boost} for 30 minutes<br>${formatNumber(item.price)} cash<br>${soldOut ? "sold out today" : "1 left today"}`, "#9370db", soldOut ? [] : [["buy", () => {buyDailyItem(name); refresh()}]]))
		}
		const next = rodTier() + 1
		if(rodTiers[next]){
			const rod = rodTiers[next]
			const needs = rodTierUnlocked(next) ? "" : `<br>needs ${next === 6 ? "COOLEST rod" : `cooler rod level ${next}`}`
			container.append(shopCard(`media/fishingrodtier${next}.png`, `tier ${next} rod<br>${rod.perk}${next > 1 ? "<br>and your other rod perks get stronger" : ""}<br>${formatNumber(rod.price)} cash${needs}`, "#000", needs ? [] : [["buy", () => {buyRod(); refresh()}]]))
		}
		for(const bait of baitTypes){
			const price = baitBuyPrice(bait)
			container.append(shopCard(`media/fumo_fishing/bait/${bait}_bait.webp`, `${bait.replace(/_/g, " ")}<br>${formatNumber(price)} cash<br>${baitStockLeft(bait)} left today`, baitRarities[baitRarityOf(bait)].color, [
				["buy 1", () => {buyBait(bait, 1); refresh()}],
				["buy all", () => {buyBait(bait, Infinity); refresh()}],
			]))
		}
		return
	}
	if(tab === "sell"){
		for(const fumo of fumos.all){
			const owned = player.fumos[fumo.name][fumoStats.owned]
			if(owned <= 0) continue
			container.append(shopCard(fumo.imageSrc, `${fumo.name.replace(/_/g, " ")} x${formatNumber(owned)}<br>${formatNumber(fumoSellPrice(fumo))} cash each`, "#000", [
				["sell 1", () => {sellFumo(fumo.name, 1); refresh()}],
				["sell all", () => {sellFumo(fumo.name, Infinity); refresh()}],
			]))
		}
		for(const bait of baitTypes){
			if(player.bait[bait] <= 0) continue
			container.append(shopCard(`media/fumo_fishing/bait/${bait}_bait.webp`, `${bait.replace(/_/g, " ")} x${formatNumber(player.bait[bait])}<br>${formatNumber(baitSellPrice(bait))} cash each`, baitRarities[baitRarityOf(bait)].color, [
				["sell 1", () => {sellBait(bait, 1); refresh()}],
				["sell all", () => {sellBait(bait, Infinity); refresh()}],
			]))
		}
		return
	}
	for(const [name, item] of Object.entries(dailyItems)){
		const owned = player.shop.items[name] ?? 0
		const activeFor = (player.shop.active[name] ?? 0) - Date.now()
		if(owned <= 0 && activeFor <= 0) continue
		container.append(shopCard(`media/fumo_fishing/shop/${item.image}.webp`, `${name} x${owned}<br>${item.amount}x ${item.boost}${activeFor > 0 ? `<br>active for ${msToTime(activeFor)}` : ""}`, "#9370db", owned > 0 ? [["use", () => {useDailyItem(name); refresh()}]] : []))
	}
	for(const bait of baitTypes){
		const card = get("shop-card-copy").cloneNode(true)
		card.removeAttribute("id")
		card.classList.toggle("active-bait", player.activeBait === bait)
		card.onclick = () => {
			player.activeBait = player.activeBait === bait ? "" : bait
			createGenerationProbabilities()
			shopSwitchTab(button, tab)
		}
		card.style.borderColor = Object.values(baitRarities).find(rarity => rarity.baits.includes(bait)).color
		card.innerHTML = `<img src="media/fumo_fishing/bait/${bait}_bait.webp"><div>${bait.replace(/_/g, " ")}: ${formatNumber(player.bait[bait])}</div>`
		container.append(card)
	}
}