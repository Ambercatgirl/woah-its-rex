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
	if(Math.random() >= 1 / (100000 - 10000 * player.skills[12])) return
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
	return Object.values(baitRarities).find(rarity => rarity.baits.includes(bait)).boost
}
function useBait(fumo){
	if(baitBoost(fumo) <= 1) return
	let keepChance = 0.05 * player.skills[7]
	keepChance *= 1.05 ** player.skills[8]
	keepChance **= 1 / 1.01 ** player.skills[9]
	if(Math.random() < keepChance) return
	player.bait[player.activeBait]--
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
		stats: "theres many stats for finding fumos out in the wild, we have: fumo fortune (+1% chance for double drops, at 100 its +1% for triple, and so on), fumo power (its just luck), fumo speed (its just speed), and higher tier rods give you abilities like normal pickaxes",
		shop: "i have no clue what this will do",
		bait: "we have lots of bait over at the shop or something"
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
		let layerOre = layerList[fumo.layer[0]].at(-1)
		const fumoLocation ="found in "+ (oreList[layerOre].hasImage ? `<img src="${oreList[layerOre].src}">` : layerOre)
		for (const name of thisCard.getElementsByClassName("fumo-name")) name.textContent = fumoName
		for (const level of thisCard.getElementsByClassName("fumo-level")) level.textContent = fumoLevel
		thisCard.getElementsByClassName("fumo-image")[0].src = `media/fumo_fishing/${this.tab}/${fumo.name}.webp`
		for (const location of thisCard.getElementsByClassName("fumo-location")) location.innerHTML = fumoLocation
		thisCard.getElementsByClassName("fumo-tier")[0].textContent = "Tier "+fumo.tier

		thisCard.onclick = ()=>{flipFumoCard(thisCard)}
		get("fumo-card-container").append(thisCard)
	}
	get("fumodex").style.display="block"
	jim.fumodexOpen = true
}

function closeFumodex(){
	get("fumodex").style.display="none"
	jim.fumodexOpen = false
	jimSay(`by the way have you seen my hat and my polo ball they got stolen recently`)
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
			<div>Path tier: ${player.upgrades2.fishing_rod.fumoPath[i]}</div>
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

function openShop(close=false){
	if(close){
		get("shop-window").style.display = "none"
		return
	}
	get("shop-window").style.display = "flex"
}
function shopSwitchTab(button, tab){
	get("shop-tab-select").getElementsByClassName("active-shop-tab")[0].classList.remove("active-shop-tab")
	button.classList.add("active-shop-tab")
	//fill shop-tab-container ...
	const container = get("shop-tab-container")
	container.querySelectorAll(".shop-card:not(#shop-card-copy)").forEach(card => card.remove())
	if(tab !== "inventory") return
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