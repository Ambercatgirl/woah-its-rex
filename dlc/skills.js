let tempSkills = {
	skillIdCheck: new Set,
	boundsX: [0, 0],
	boundsY: [0, 0],
	ctx: undefined,//defined in init()
	spacing: {
		x: 400,
		y: 180
	},
	openedNode: undefined,
	dragging: 0,
	canvasSize: [0, 0],
}

function startSkillTreeDrag() {
	let totalX = 0, totalY = 0
	let cursorPos = []
	let totalOffset = [0, 0]
	//element position
	const tree = get("skill-tree")
	let rect = tree.getBoundingClientRect()
	let posX = Number(tree.style.left.replace("px", ""))
	let posY = Number(tree.style.top.replace("px", ""))

	let move = (e) => {
		if (cursorPos[0] === undefined) {
			cursorPos[0] = e.clientX
			cursorPos[1] = e.clientY
		}
		//drag treshold
		if (totalX < 15 && totalY < 15) {
			totalX += Math.abs(e.clientX - cursorPos[0])
			totalY += Math.abs(e.clientY - cursorPos[1])
		}
		totalOffset[0] += e.clientX - cursorPos[0]
		totalOffset[1] += e.clientY - cursorPos[1]

		cursorPos[0] = e.clientX
		cursorPos[1] = e.clientY

		if (totalX >= 15 || totalY >= 15) {
			tempSkills.dragging = true

			rect = tree.getBoundingClientRect()
			let left = posX + totalOffset[0]
			left = Math.min(0, left)
			left = Math.max(-1 * rect.width, left)
			tree.style.left = left

			let top = posY + totalOffset[1]
			top = Math.min(0, top)
			top = Math.max(-1 * rect.height, top)
			tree.style.top = top
		}
	}

	let leave = () => {
		get("skill-tree-window").removeEventListener("pointerup", leave)
		get("skill-tree-window").removeEventListener("pointerleave", leave)
		get("skill-tree-window").removeEventListener("pointermove", move)
		if (tempSkills.dragging === true) tempSkills.dragging = Date.now()
	}

	get("skill-tree-window").addEventListener("pointermove", move)
	get("skill-tree-window").addEventListener("pointerleave", leave)
	get("skill-tree-window").addEventListener("pointerup", leave)

}

let playerSkillObj = []

let skillList = []

function setupSkillTree() {
	for (const skill of skillList) {
		const card = get("skill-tree-node-copy")
		let thisCard = card.cloneNode(true)
		skill.targetElement = thisCard
		thisCard.removeAttribute("id")
		thisCard.classList.add("st-closed")
		thisCard.getElementsByClassName("stn-label")[0].textContent = skill.name
		thisCard.style = `
			left: ${tempSkills.spacing.x * (skill.position[0] + Math.abs(tempSkills.boundsX[0]))};
			bottom: ${tempSkills.spacing.y * (skill.position[1] + Math.abs(tempSkills.boundsY[0]))}
		`
		thisCard.addEventListener('click', skill.open)
		get("skill-tree-nodes").append(thisCard)
		skill.update()
	}

	//250 and 100 is node dimensions, 400 and 180 is arbitrarily chosen spacing from 5 lines above
	let width = 250 + tempSkills.spacing.x * (Math.abs(tempSkills.boundsX[0]) + Math.abs(tempSkills.boundsX[1]))
	get("skill-tree-lines").width = width
	tempSkills.canvasSize[0] = width
	get("skill-tree").style.width = width + "px"
	get("skill-tree-nodes").style.width = width + "px"
	let height = 100 + tempSkills.spacing.y * (Math.abs(tempSkills.boundsY[0]) + Math.abs(tempSkills.boundsY[1]))
	get("skill-tree-lines").height = height
	tempSkills.canvasSize[1] = height
	get("skill-tree").style.height = height + "px"
	get("skill-tree-nodes").style.height = height + "px"
	//focus on 0,0
	get("skill-tree").style.left = `${-1 * Math.abs(tempSkills.boundsX[0]) * tempSkills.spacing.x - 125}px`
	get("skill-tree").style.top = `${-1 * Math.abs(tempSkills.boundsY[1]) * tempSkills.spacing.y - 150}px`
}

function updateSkillTreeLines() {
	tempSkills.ctx.clearRect(0, 0, get("skill-tree-lines").width, get("skill-tree-lines").height)
	for (const skill of skillList) {
		skill.drawConnectors()
	}
}

function zoomSkillTree(direction){
	if(typeof(direction)==="object"){
		direction = direction.deltaY<0 ? 1 : -1
	}
	if(this.scale === undefined)this.scale = 1
	let values = [0.1, 0.2, 0.5, 0.75, 1, 2 ,3 ,5]
	let current = values.indexOf(this.scale)
	current += direction
	current = Math.min(Math.max(current, 0), values.length-1)
	const tree = get("skill-tree")
	let ratio = values[current] / this.scale
	tree.style.top = Number(tree.style.top.replace("px","")*ratio)+"px" 
	tree.style.left = Number(tree.style.left.replace("px","")*ratio)+"px" 
	this.scale = values[current]
	document.documentElement.style.setProperty("--skill-tree-scale", this.scale)
}

class Skill {
	constructor(skill) {
		if (tempSkills.skillIdCheck.has(skill.id)) {
			alert(`a very bad thing has happened with skill id ${skill.id} (it's duplicated)`)
		}
		playerSkillObj.push(0)
		this.id = skill.id
		tempSkills.skillIdCheck.add(this.id)
		this.name = skill.name
		this.description = skill.description
		this.levelCosts = skill.cost
		this.growth = skill.growth ?? 1
		this.maxLevel = skill.maxLevel
		this.position = skill.position
		this.parents = skill.parents

		tempSkills.boundsX[0] = Math.min(this.position[0], tempSkills.boundsX[0])
		tempSkills.boundsX[1] = Math.max(this.position[0], tempSkills.boundsX[1])
		tempSkills.boundsY[0] = Math.min(this.position[1], tempSkills.boundsY[0])
		tempSkills.boundsY[1] = Math.max(this.position[1], tempSkills.boundsY[1])

		skillList[this.id] = this
		this.open = this.open.bind(this)
		this.buy = this.buy.bind(this)
		this.targetElement = ""
	}
	get cost() {
		const level = Math.min(player.skills[this.id], this.maxLevel - 1)
		if(Array.isArray(this.levelCosts)) return this.levelCosts[level]
		return Object.fromEntries(Object.entries(this.levelCosts).map(([fumo, amount]) => [fumo, Math.round(amount * this.growth ** level)]))
	}
	drawConnectors() {
		let ctx = tempSkills.ctx
		for (const parent of this.parents) {
			let center = tempSkills.canvasSize[1] / 2
			let flipOverX = (point) => {
				return (point - center) * -1 + center
			}
			ctx.beginPath()
			ctx.moveTo(
				125 + tempSkills.spacing.x * (Math.abs(tempSkills.boundsX[0]) + this.position[0]),
				flipOverX(50 + tempSkills.spacing.y * (Math.abs(tempSkills.boundsY[0]) + this.position[1]))
			)
			ctx.lineTo(
				125 + tempSkills.spacing.x * (Math.abs(tempSkills.boundsX[0]) + skillList[parent[0]].position[0]),
				flipOverX(50 + tempSkills.spacing.y * (Math.abs(tempSkills.boundsY[0]) + skillList[parent[0]].position[1]))
			)

			ctx.lineWidth = 30
			ctx.strokeStyle = "white"
			ctx.stroke()
			ctx.lineWidth = 25
			ctx.strokeStyle = player.skills[parent[0]] >= parent[1]? "green" : "red"
			ctx.stroke()
		}

	}
	open() {
		if (tempSkills.dragging === true || Date.now() - tempSkills.dragging < 50) return
		//cancel clearing of this node
		clearTimeout(this.targetElement.clearExpandedTimeout)
		//fill extra info
		let str = ""
		const cost = this.cost
		let costArr = Object.keys(cost)
		for(let i=0; i<costArr.length; i++){
			str+="<div class=stn-fumo-expanded-row>"
			str+=`<img src=${fumos.byName[costArr[i]].imageSrc}>`
			str+=`<span>${costArr[i].replace(/_/g, " ")}</span>`
			str+=`<span class="stn-fumo-count">${formatNumber(fumos.byName[costArr[i]].owned())}/${formatNumber(cost[costArr[i]])}</span>`
			str+="</div>"
		}
		this.targetElement.getElementsByClassName("expanded")[0].innerHTML = str

		if (tempSkills.openedNode && tempSkills.openedNode !== this.targetElement) {
			let todelete = tempSkills.openedNode
			todelete.classList.remove("st-opened")
			todelete.classList.add("st-closed")
			todelete.clearExpandedTimeout = setTimeout(() => {
				todelete.getElementsByClassName("expanded")[0].textContent=""
			}, 500);
		}
		tempSkills.openedNode = this.targetElement
		this.targetElement.classList.remove("st-closed")
		this.targetElement.classList.add("st-opened")
		get("skill-tree-description").textContent = this.description
		get("buy-skill-button").onclick = this.buy
	}
	buy() {
		if(player.skills[this.id] >= this.maxLevel) return 
		for(const parent of this.parents){
			if(player.skills[parent[0]] < parent[1]) return //wawa
		}
		const cost = this.cost
		for(const fumo of Object.keys(cost)){
			if(fumos.byName[fumo].owned() < cost[fumo]){
				return //not enough of fumos
			}
		}
		for(const fumo of Object.keys(cost)){
			player.fumos[fumo][fumoStats.owned] -= cost[fumo]
		}
		player.skills[this.id]++
		for(const skill of skillList) skill.update()
		updateSkillTreeLines()
		getFishingPower(true)
		getFishingFortune(true)
		decideOnWhatJimShouldLookLike()
		updateAllLayers()
		if(player.stats.currentPickaxe === "fishing_pole") updateSpeed()
		get("jimPhoneButton").style.display = player.skills[21] ? "flex" : "none"
	}
	lock() {
		const locked = this.parents.some(([id, level]) => player.skills[id] < level)
		this.targetElement.classList.toggle("st-locked", locked)
	}
	update() {
		let levelText = ""
		if(player.skills[this.id] === this.maxLevel) levelText = "MAX."
		else levelText = `${player.skills[this.id]}/${this.maxLevel}`
		this.targetElement.getElementsByClassName("stn-level")[0].textContent = levelText
		this.lock()

		const cost = this.cost
		const costArr = Object.keys(cost)
		//short list of fumos
		let str = costArr.slice(0, 3).map(fumo => `<img src=${fumos.byName[fumo].imageSrc}>`).join("")
		if(costArr.length > 3) str += `+${costArr.length-3}`
		this.targetElement.getElementsByClassName("short")[0].innerHTML = str

		let progress = 0
		for(const fumo of costArr) progress += Math.min(1, player.fumos[fumo][fumoStats.owned]/cost[fumo]) / costArr.length
		this.targetElement.getElementsByClassName("stn-progress-bar")[0].childNodes[0].style.width = String(100*progress)+"%"
		if(tempSkills.openedNode === this.targetElement)this.open() //reconstruct extended fumo list if you're seeing it
		//update currencies and effect displays
	}
}
let skills = {

}

new Skill({
	id: 0,
	name: "Welcome to fumo fishing",
	description: "Unlocks the shop",
	maxLevel: 1,
	cost: {"Ikuyo_Kita": 540, "Kaito": 460, "Meiko": 540},
	position: [0, 0],
	parents: [],
})
new Skill({
	id: 1,
	name: "fumo-ical speed",
	description: "increases your speed by 1.5x while using a fishing rod",
	maxLevel: 5,
	cost: [
		{"Ikuyo_Kita": 1200, "Meiko": 1200},
		{"Ikuyo_Kita": 4800, "Kaito": 3800},
		{"Megurine_Luka": 10000},
		{"Megurine_Luka": 30000, "Amechan": 25000},
		{"Nijika_Ijichi": 480e3, "Ryo_Yamada": 480e3},
	],
	position: [-1, 1],
	parents: [[0, 1]],
})
new Skill({
	id: 2,
	name: "tier up",
	description: "increases your tier (every fumo has a tier,  you need to be at that tier or above to find it)",
	maxLevel: 6,
	cost: [
		{"Ikuyo_Kita": 2700, "Kaito": 2100},
		{"Utano_Shiratama": 1200, "Megurine_Luka": 1100},
		{"Hitori_Gotoh": 3700, "Nijika_Ijichi": 3700, "Ryo_Yamada": 3700},
		{"Kagamine_Rin": 78000, "Len_Kagamine": 78000},
		{"Hatsune_Miku": 140e3, "KAngel": 540e3},
		{"Hatsune_Miku": 2.6e6, "Kagamine_Rin": 17e6, "Len_Kagamine": 17e6},
	],
	position: [-2, 2],
	parents: [[1, 1]],
})
new Skill({
	id: 3,
	name: "fumo power",
	description: "1.15x power while using a fishing rod",
	maxLevel: 10,
	cost: {"Utano_Shiratama": 650, "Amechan": 410},
	growth: 6.8,
	position: [-3, 3],
	parents: [[2, 1]],
})
new Skill({
	id: 4,
	name: "branching out",
	description: "unlocks the gacha and touhou skills",
	maxLevel: 1,
	cost: {"Ikuyo_Kita": 4800, "Utano_Shiratama": 590, "Amechan": 500},
	position: [-4, 4],
	parents: [[3, 1]],
})
new Skill({
	id: 5,
	name: "beginner bait",
	description: "doubles stock of bait in the shop",
	maxLevel: 3,
	cost: [
		{"Special_Week": 11000, "China_Kuramoto": 1800, "Ruby_Rose": 1800, "Grass_Wonder": 1800},
		{"Mao_Arimura": 38e6, "Silence_Suzuka": 220e6},
		{"Kotonoha": 2.7e9, "Owari": 430e6, "Belfast": 9.5e9},
	],
	position: [-5, 3],
	parents: [[4, 1]],
})
new Skill({
	id: 6,
	name: "fumore tracker",
	description: "lets you use the ore tracker on fumos",
	maxLevel: 1,
	cost: {"Momiji_Inubashiri": 12000, "Renko_Usami": 1900},
	position: [-3, 5],
	parents: [[4, 1]],
})
new Skill({
	id: 7,
	name: "forbidden knowledge",
	description: "+5% chance to not consume bait (ADDITIVE)",
	maxLevel: 5,
	cost: [
		{"Sayori": 20000, "Natsuki": 3200},
		{"Sayori": 67000, "Natsuki": 9700},
		{"Sayori": 130e3, "Natsuki": 19000, "Yuri": 1800},
		{"Natsuki": 300e6, "Yuri": 48e6},
		{"Yuri": 2.7e9, "Monika": 11e6},
	],
	position: [-6, 4],
	parents: [[5, 1]],
})
new Skill({
	id: 8,
	name: "forbidden-er knowledge",
	description: "+5% chance to not consume bait (MULTIPLICATIVE)",
	maxLevel: 15,
	cost: {"Natsuki": 58000, "Yuri": 8800},
	growth: 2.3,
	position: [-7, 5],
	parents: [[7, 3]],
})
new Skill({
	id: 9,
	name: "forbidden-est knowledge",
	description: "^1.01 chance to not consume bait",
	maxLevel: 3,
	cost: [
		{"Monika": 31000},
		{"Monika": 760e3},
		{"Natsuki": 68e9, "Yuri": 11e9, "Monika": 43e6},
	],
	position: [-8, 6],
	parents: [[8, 10]],
})
new Skill({
	id: 10,
	name: "bait fortune",
	description: "+10% chance to get 1 extra bait when you find bait",
	maxLevel: 10,
	cost: [
		{"Rinami_Himesaki": 47000, "Sheffield": 7400, "Chapayev": 7400},
		{"Sumika_Shiun": 58000, "Red_Hood": 9200, "Ichihime": 9200, "Kaoruko_Waguri": 9200},
		{"Makoto": 64000, "Jill": 10000, "Marin_Kitagawa": 10000, "Baltimore": 1600},
		{"Saki_Hanami": 96e6, "Mari_Makinami": 96e6, "Ushiromiya_Battler": 96e6, "Kukuru_Yato": 96e6},
		{"Lilja_Katsuragi": 140e6, "Weiss_Schnee": 22e6, "El_Condor_Pasa": 22e6, "Misaki_Tobisawa": 22e6},
		{"Sena_Juo": 66e6, "Dana": 66e6, "Ume_Hanami": 10e6, "Sekai": 10e6},
		{"Bremerton": 70e6, "Manhattan_Cafe": 70e6, "New_Jersey": 1.7e6},
		{"Takao": 1.4e9, "Mai_Sakurajima": 220e6, "Musashi": 35e6, "Yuki_Minakami": 35e6},
		{"Azuma": 1.7e9, "Asuka_Langley": 1.7e9, "Cheshire": 260e6, "Saya": 6.6e6},
		{"Formidable": 6.8e9, "Unzen": 6.8e9, "Kearsarge": 1.1e9},
	],
	position: [-6, 2],
	parents: [[5, 1]],
})
new Skill({
	id: 11,
	name: "bait theivery",
	description: "makes bait fortune also work with the shop",
	maxLevel: 3,
	cost: [
		{"Laffey": 4.7e6, "Misuzu_Hataya": 120e3, "Dorothy_Haze": 19000},
		{"Noshiro": 97e6, "Scarlet": 15e6, "Yang_Xiao_Long": 15e6},
		{"Blake_Belladonna": 3.1e9, "Hiro_Shinosawa": 490e6, "Mita": 77e6},
	],
	position: [-7, 1],
	parents: [[10, 3]],
})
new Skill({
	id: 12,
	name: "scavenge",
	description: "decreases the rarity of bait, by 10,000 each upgrade",
	maxLevel: 5,
	cost: [
		{"Kashino": 13e6, "Prinz_Eugen": 2e6, "Agnes_Tachyon": 51000},
		{"Temari_Tsukimura": 48e6, "Akagi": 7.7e6, "Atago": 1.2e6},
		{"Le_Malin": 57e6, "Amico": 57e6, "Taihou": 9e6},
		{"Femme_Soule": 6.6e6, "Kaworu_Nagisa": 1e6},
		{"Tsubame_Amaya": 900e6, "Agir": 140e6},
	],
	position: [-8, 0],
	parents: [[11, 1]],
})
new Skill({
	id: 13,
	name: "jims hat",
	description: "gives jim a brand new hat, increases the number of paths active at once by 1, and unlocks more (optional) upgrades",
	maxLevel: 1,
	cost: {"Rapunzel": 33e6, "Snow_White": 26e6, "Yuzu": 4.2e6, "Nobeta": 4.8e6},
	position: [-8, 3],
	parents: [[12, 3], [9, 1]],
})
new Skill({
	id: 14,
	name: "dark patterns",
	description: "the first time you buy bait from the shop, the amount you earn will be multiplied by 100, furthermore if this is at level 2 this also applies to bait found (both can be triggered daily)",
	maxLevel: 2,
	cost: [
		{"Beatrice": 1.1e6, "Shimakaze": 1.1e6},
		{"Shinano": 6e6, "Hindenburg": 3.6e6},
	],
	position: [-6.5, 3],
	parents: [[13, 1]],
})
new Skill({
	id: 15,
	name: "loyalty points",
	description: "jim airlines promotes you to a platinum customer due to your purchases (decreases cost of bait by 10%)",
	maxLevel: 3,
	cost: [
		{"Kotone_Fujita": 290e3},
		{"Shinji_Ikari": 1.3e9, "Ulrich": 33e6, "Modernia": 1.5e6},
		{"Dorothy": 290e6, "Kaga": 1.8e9, "Sora_Kasugano": 1e9, "Empress": 19e6},
	],
	position: [-9, 3],
	parents: [[13, 1]],
})
new Skill({
	id: 16,
	name: "cooler rod",
	description: "increases how cool your rod looks (after buying it from jim!), which also gives it stat upgrades",
	maxLevel: 5,
	cost: [
		{"Hitori_Gotoh": 420, "Nijika_Ijichi": 420, "Ryo_Yamada": 420},
		{"Hitori_Gotoh": 2700, "Nijika_Ijichi": 2700, "Ryo_Yamada": 2700},
		{"Hitori_Gotoh": 1.4e6, "Nijika_Ijichi": 1.4e6, "Ryo_Yamada": 1.4e6},
		{"Hitori_Gotoh": 5.8e6, "Nijika_Ijichi": 5.8e6, "Ryo_Yamada": 5.8e6},
		{"Hitori_Gotoh": 12e6, "Nijika_Ijichi": 12e6, "Ryo_Yamada": 12e6},
	],
	position: [-5, 5],
	parents: [[4, 1]],
})
new Skill({
	id: 17,
	name: "rod quality",
	description: "increases your rod quality, it does nothing... or does it?",
	maxLevel: 100,
	cost: {"Kagamine_Rin": 1.6e6, "Len_Kagamine": 1.6e6},
	growth: 1.071,
	position: [-6, 6],
	parents: [[16, 5]],
})
new Skill({
	id: 18,
	name: "COOLEST rod",
	description: "lets you upgrade your fishing rod to the highest tier",
	maxLevel: 1,
	cost: {"Adachi_Rei": 12e6, "Rei_Ayanami": 12e6},
	position: [-7, 7],
	parents: [[17, 100]],
})
new Skill({
	id: 19,
	name: "fumo events",
	description: "lets (non naval) events effect fumos, also buffs all events effects by 10x",
	maxLevel: 1,
	cost: {"Clownpiece": 1.7e6, "Doremy_Sweet": 270e3, "Sanae_Kochiya": 44000},
	position: [-2, 6],
	parents: [[6, 1]],
})
new Skill({
	id: 20,
	name: "fumo terror",
	description: "lets terrestrial terror work on fumos, and each upgrade makes the formula for blocks broken more lenient",
	maxLevel: 5,
	cost: [
		{"Nazrin": 3.2e6, "Tenshi_Hinanawi": 510e3, "Utsuho_Reiuzi": 13000},
		{"Reisen_Udongein": 760e6, "Sagume_Kishin": 19e6, "Nue_Houjuu": 3e6, "Junko": 480e3},
		{"Hanyasushin_Keiki": 510e6, "Sekibanki": 510e6, "Yukari_Yakumo": 80e6, "Komachi_Onozuka": 13e6},
		{"Rinnosuke": 20e9, "Eirin_Yagokoro": 510e6, "Chimata_Tenkyuu": 81e6, "Hisami_Yomotsu": 81e6},
		{"Nitori_Kawashiro": 76e9, "Alice_Margatroid": 76e9, "Hecatia_Lapislazuli": 1.9e9},
	],
	position: [-1, 7],
	parents: [[19, 1]],
})
new Skill({
	id: 21,
	name: "fumo collector",
	description: "lets infinity collector work on fumos, thus making fumo tracker useless, and instead will make it let you call jim",
	maxLevel: 1,
	cost: {"Shikieiki": 5e6, "Marisa_Kirisame": 740e3, "Youmu_Konpaku": 110e3, "Yuyuko_Saigyouji": 18000},
	position: [0, 8],
	parents: [[20, 1]],
})
new Skill({
	id: 22,
	name: "fortunate",
	description: "+10% fortune (ADDITIVE)",
	maxLevel: 30,
	cost: {"Reimu_Hakurei": 3500, "Marisa_Kirisame": 3500},
	growth: 1.667,
	position: [-4, 6],
	parents: [[6, 1]],
})
new Skill({
	id: 23,
	name: "fortunater",
	description: "+5% fortune (MULTIPLICATIVE)",
	maxLevel: 10,
	cost: [
		{"Suwako_Moriya": 260e3, "Maribel_Hearn": 42000, "Yuka_Kazami": 1000},
		{"Rumia": 280e3, "Mononobe_no_Futo": 44000, "Seija_Kijin": 6900},
		{"Kutaka_Niwatari": 43e6, "Fujiwara_no_Mokou": 6.8e6, "Yuuma_Toutetsu": 1.1e6},
		{"Aya_Shameimaru": 4.7e6, "Shion_Yorigami": 4.7e6, "Suika_Ibuki": 750e3, "Usami_Sumireko": 750e3},
		{"Sakuya_Izayoi": 110e6, "Parsee_Mizuhashi": 2.8e6},
		{"Kagerou_Imaizumi": 320e6, "Kokoro_Hatano": 51e6},
		{"Rin_Kaenbyou": 8.7e6},
		{"Komachi_Onozuka": 120e6, "Okina_Matara": 19e6},
		{"Satori_Komeiji": 72e6},
		{"Tewi_Inaba": 1.4e9},
	],
	position: [-5, 7],
	parents: [[22, 5]],
})
new Skill({
	id: 24,
	name: "fortunatest",
	description: "^1.05 fortune",
	maxLevel: 3,
	cost: [
		{"Tewi_Inaba": 240e3, "Kaguya_Houraisan": 34000},
		{"Tewi_Inaba": 7.4e6, "Kaguya_Houraisan": 1.2e6},
		{"Tewi_Inaba": 51e6, "Kaguya_Houraisan": 8.1e6, "Yachie_Kicchou": 1.3e6},
	],
	position: [-6, 8],
	parents: [[23, 2]],
})
new Skill({
	id: 25,
	name: "jim's water polo ball",
	description: "gives jim a brand new water polo ball, increases the number of paths active at once by 1, and unlocks more (optional) upgrades",
	maxLevel: 1,
	cost: {"Cirno": 410e6, "Daiyousei": 410e6, "Kogasa_Tatara": 64e6, "Seiga_Kaku": 9.6e6, "Kaguya_Houraisan": 220e3},
	position: [-3, 8],
	parents: [[24, 1],[21, 1]],
})
new Skill({
	id: 26,
	name: "fumo wisdom",
	description: "increases fumo level 50% quicker per tier",
	maxLevel: 10,
	cost: [
		{"Hong_Meiling": 24e6, "Keine_Kamishirasawa": 2.1e6, "Patchouli": 600e3},
		{"Ran_Yakumo": 400e6, "Koishi_Komeiji": 10e6, "Minamitsu_Murasa": 10e6},
		{"Chen": 1.1e9, "Wriggle_Nightbug": 1.1e9, "Koakuma": 170e6, "Kasen_Ibaraki": 4e6},
		{"Joon_Yorigami": 900e6, "Mystia_Lorelei": 900e6, "Miko": 3.5e6},
		{"Hina_Kagiyama": 39e6, "Keine_Kamishirasawa": 39e6},
		{"Hatate_Himekaidou": 120e6, "Megumu": 18e6},
		{"Byakuren_Hijiri": 32e6},
		{"Tsukasa_Kudamaki": 15e9, "Patchouli": 390e6},
		{"Miko": 430e6},
		{"Keine_Kamishirasawa": 3e9, "Patchouli": 840e6},
	],
	position: [-3, 6.5],
	parents: [[25, 1]],
})
new Skill({
	id: 27,
	name: "more fumo power",
	description: "x1.01 power for every skill level bought",
	maxLevel: 2,
	cost: [
		{"Flandre_Scarlet": 450e3, "Remilia_Scarlet": 450e3},
		{"Flandre_Scarlet": 30e6, "Remilia_Scarlet": 30e6, "Patchouli": 190e6},
	],
	position: [-3, 9],
	parents: [[25, 1]],
})
new Skill({
	id: 28,
	name: "jims revenge",
	description: "jim finally gets his revenge on john",
	maxLevel: 1,
	cost: {"Adachi_Rei": 53000, "Rei_Ayanami": 53000},
	position: [-12, 12],
	parents: [[25, 1],[13,1],[16,1]],
})
new Skill({
	id: 29,
	name: "???",
	description: "lets you mine 🐱, your reward, hyper, first anniversary cake, sakura, evil flag, water buffalo, cateye, and singularity egg if you have one of them (other than 🐱 and your reward) in the flute layer",
	maxLevel: 1,
	cost: Object.fromEntries(fumos.all.map(fumo => [fumo.name, 25e6])),
	position: [12, -12],
	parents: [],
})
const secretOres = {
	"YourReward": 4e24,
	"Hyper": 1e25,
	"First Anniversary Cake": 1e25,
	"Sakura": 1e25,
	"evilFlag": 2e25,
	"🐃": 2e25,
	"singularityEgg": 2e25,
	"cateye": 2.5e25,
	"🐱": 1e26,
}
function checkSecretOres() {
	if(!player.skills[29]) return
	for(const ore in secretOres){
		if(specialOreValues[ore]) continue
		if(!["🐱", "YourReward"].includes(ore) && !indexHasOre(ore)) continue
		specialOreValues[ore] = {newBaseRarity: secretOres[ore], layerToChange: "fluteLayer"}
		insertIntoLayers({ore: ore, layers: ["fluteLayer"], useLuck: true})
	}
}
if (Math.max(...tempSkills.skillIdCheck) + 1 !== tempSkills.skillIdCheck.size) alert("some skill id is missing")