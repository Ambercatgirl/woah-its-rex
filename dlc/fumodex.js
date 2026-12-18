let fumos = {
	byType: [],
	byName: [],
	all: [],
	nameList: new Set(),
	pathNames: ["music","gacha","touhou"],
}

function insertFumosIntoLayers() {
	for(const fumo of fumos.all){
		for (const x of fumo.layer) {
			let layer = layerDictionary[x]
			if (!layer.layer.includes(fumo.name)){
				for (let i=0; i<layer.layer.length; i++){
					if(fumo.getRarity() < layer.probabilities[i]){
						layer.layer.splice(i, 0, fumo.name);
						break;
					}
				}
			}
		}
	}
	updateAllLayers();
}

function getFishingPower(recalculate=false){ //fumo luck
	this.fishingPower??=1
	if(!recalculate)return this.fishingPower
	let fishingPower = 1
	fishingPower *= 1.15 ** player.skills[3]
	fishingPower *= 1.01 ** (player.skills.reduce((a, b) => a + b, 0) * player.skills[27])
	fishingPower *= rodPerk("fumo power") * shopBoost("fumo power")
	return this.fishingPower = fishingPower
}

function getFishingFortune(recalculate=false){ //chance for an extra fumo
	this.fishingFortune??=1
	if(!recalculate)return this.fishingFortune
	let fishingFortune = 1
	fishingFortune += 0.1 * player.skills[22] //WE seem to have fishing fortune.
	fishingFortune *= rodPerk("fumo fortune")
	fishingFortune *= 1.05 ** player.skills[23]
	fishingFortune **= 1.05 ** player.skills[24]
	fishingFortune *= shopBoost("fumo fortune")
	return this.fishingFortune = fishingFortune
}

const playerFumoObject = {}

const fumoStats = {
	//this is for access like player.fumos[fumo.name][fumoStats.level]
	level: 0,
	xp: 1,
	found: 2,
	owned: 3,
}
class Fumo {
	constructor(FUMO){
		this.name = FUMO.name
		this.layer = FUMO.layer
		this.tier = FUMO.tier
		this.type = FUMO.type
		this.tags = FUMO.tags
		this.imageSrc = `media/fumo_fishing/${this.type}/${this.name}.webp` 
		playerFumoObject[this.name] = [0,0,0,0]
		
		fumos.byName[FUMO.name] = this
		fumos.all.push(this)
		fumos.nameList.add(this.name)
		fumos.byType[this.type]??=[]
		fumos.byType[this.type].push(this)
		fumos.byType[this.type] = fumos.byType[this.type].sort((a,b)=>a.tier - b.tier)
	}
	getBaseRarity(){
		return 10000 ** (1+((this.tier-1)*0.2))
	}
	getRarity(){
		if(player.stats.currentPickaxe !== "fishing_pole") return 0
		if(player.activePath[fumos.pathNames.indexOf(this.type)] === 0) return 0 //wrong path
		if(this.tier > player.skills[2] + 1) return 0
		//something with fishing power needs to exist
		let rarity = 1/this.getBaseRarity()
		rarity *= getFishingPower()
		rarity *= baitBoost(this)
		if(player.skills[19] && currentActiveEvent !== undefined) rarity *= getEventBoost(currentActiveEvent.name)
		return rarity
	}
	getVariant(){
		return 1
	}
	addFumo(variant, doubleCatch=true, amount=1){
		let playerFumo = player.fumos[this.name]
		let ff = (getFishingFortune() + 0.1 * playerFumo[fumoStats.level]) * amount
		let amountToGive
		amountToGive = Math.random() < ff%1 ? Math.ceil(ff) : Math.floor(ff) 
		playerFumo[fumoStats.owned] += amountToGive
		playerFumo[fumoStats.found] += amount
		if(playerFumo[fumoStats.found] === amount && player.activeBait === "unfound") createGenerationProbabilities()
		const xp = 10 * variant * 1.5 ** player.skills[26] * shopBoost("fumo xp")
		let catches = amount
		while(catches > 0){
			const toLevel = playerFumo[fumoStats.level] < 10 ? Math.max(1, Math.floor((this.xpToLevel() - playerFumo[fumoStats.xp]) / xp) + 1) : Infinity
			if(toLevel > catches){
				playerFumo[fumoStats.xp] += catches * xp
				break
			}
			catches -= toLevel
			this.levelUp()
		}
		if(doubleCatch && rodTier() >= 6){
			const others = fumos.all.filter(fumo => fumo.tier === this.tier && fumo !== this)
			let extra = amount * 0.25
			extra = Math.random() < extra%1 ? Math.ceil(extra) : Math.floor(extra)
			if(others.length && extra){
				const each = Math.floor(extra / others.length)
				if(each) others.forEach(fumo => fumo.addFumo(variant, false, each))
				for(let i = 0; i < extra - each * others.length; i++) others[Math.floor(Math.random() * others.length)].addFumo(variant, false)
			}
		}
	}
	xpToLevel(){
		//level formula, that is 5000*(3^level*1.05) (subject to be changed)
		return 5000 * (3 ** (player.fumos[this.name][fumoStats.level]*1.05))
	}
	levelProgress(){
		const playerFumo = player.fumos[this.name]
		if(playerFumo[fumoStats.level] >= 10) return 1
		return playerFumo[fumoStats.xp] / this.xpToLevel()
	}
	levelUp(){
		let playerFumo = player.fumos[this.name]
		playerFumo[fumoStats.level] += 1
		playerFumo[fumoStats.xp] = 0
	}
	generateListEntry(){
		 const fakeOreListEntry = {'numRarity': 1/this.getRarity(), 'decimalRarity':this.getRarity(), 'hasLog': true,  'caveExclusive': false, 'spawnMessage': '', 'oreTier': 'Common', 'hasImage' : true, "src" : `media/fumo_fishing/${this.type}/${this.name}.webp`}
		 return fakeOreListEntry
	}
	owned(){
		return player.fumos[this.name][fumoStats.owned]
	}
}

new Fumo({
	name: "Laffey",
	layer: ["tvLayer"],
	tier: 1,
	type: "gacha",
	tags: ["white_silver_hair"]
})
new Fumo({
	name: "Misuzu_Hataya",
	layer: ["tvLayer"],
	tier: 3,
	type: "gacha",
	tags: ["blue_purple_magenta_hair"]
})

new Fumo({
	name: "Le_Malin",
	layer: ["brickLayer"],
	tier: 1,
	type: "gacha",
	tags: ["white_silver_hair"]
})
new Fumo({
	name: "Taihou",
	layer: ["brickLayer"],
	tier: 2,
	type: "gacha",
	tags: ["black_brown_hair"]
})
new Fumo({
	name: "Sena_Juo",
	layer: ["brickLayer"],
	tier: 3,
	type: "gacha",
	tags: ["blonde_hair"]
})
new Fumo({
	name: "Ume_Hanami",
	layer: ["brickLayer"],
	tier: 4,
	type: "gacha",
	tags: ["red_orange_hair"]
})

new Fumo({
	name: "Rinami_Himesaki",
	layer: ["waterLayer","waterLayer2"],
	tier: 1,
	type: "gacha",
	tags: ["pink_hair"]
})
new Fumo({
	name: "Sheffield",
	layer: ["waterLayer", "waterLayer2"],
	tier: 2,
	type: "gacha",
	tags: ["blonde_hair"]
})
new Fumo({
	name: "Formidable",
	layer: ["waterLayer", "waterLayer2"],
	tier: 3,
	type: "gacha",
	tags: ["white_silver_hair"]
})
 
new Fumo({
	name: "Kashino",
	layer: ["radioactiveLayer"],
	tier: 1,
	type: "gacha",
	tags: ["black_brown_hair"]
})
new Fumo({
	name: "Prinz_Eugen",
	layer: ["radioactiveLayer"],
	tier: 2,
	type: "gacha",
	tags: ["white_silver_hair"]
})
new Fumo({
	name: "Tsubame_Amaya",
	layer: ["radioactiveLayer"],
	tier: 4,
	type: "gacha",
	tags: ["black_brown_hair"]
})
new Fumo({
	name: "Agir",
	layer: ["radioactiveLayer"],
	tier: 5,
	type: "gacha",
	tags: ["white_silver_hair"]
})

new Fumo({
	name: "Lilja_Katsuragi",
	layer: ["cloudLayer", "cloudLayer2"],
	tier: 2,
	type: "gacha",
	tags: ["white_silver_hair"]
})

new Fumo({
	name: "Rapunzel",
	layer: ["paperLayer"],
	tier: 2,
	type: "gacha",
	tags: ["blonde_hair", "hat"]
})
new Fumo({
	name: "Dorothy",
	layer: ["paperLayer"],
	tier: 4,
	type: "gacha",
	tags: ["pink_hair"]
})

new Fumo({
	name: "Hiro_Shinosawa",
	layer: ["doorLayer"],
	tier: 4,
	type: "gacha",
	tags: ["blonde_hair"]
})

new Fumo({
	name: "Saki_Hanami",
	layer: ["chessLayer"],
	tier: 2,
	type: "gacha",
	tags: ["red_orange_hair"]
})
new Fumo({
	name: "Kotone_Fujita",
	layer: ["chessLayer"],
	tier: 5,
	type: "gacha",
	tags: ["blonde_hair"]
})

new Fumo({
	name: "Snow_White",
	layer: ["rockLayer"],
	tier: 2,
	type: "gacha",
	tags: ["white_silver_hair", "hat"]
})
new Fumo({
	name: "Takao",
	layer: ["rockLayer"],
	tier: 3,
	type: "gacha",
	tags: ["black_brown_hair"]
})
new Fumo({
	name: "Musashi",
	layer: ["rockLayer"],
	tier: 5,
	type: "gacha",
	tags: ["black_brown_hair"]
})

new Fumo({
	name: "Belfast",
	layer: ["checkmarkLayer"],
	tier: 2,
	type: "gacha",
	tags: ["white_silver_hair"]
})
new Fumo({
	name: "Azuma",
	layer: ["checkmarkLayer"],
	tier: 3,
	type: "gacha",
	tags: ["black_brown_hair"]
})
new Fumo({
	name: "Cheshire",
	layer: ["checkmarkLayer"],
	tier: 4,
	type: "gacha",
	tags: ["white_silver_hair"]
})

new Fumo({
	name: "Temari_Tsukimura",
	layer: ["foggyLayer"],
	tier: 1,
	type: "gacha",
	tags: ["blue_purple_magenta_hair"]
})
new Fumo({
	name: "Akagi",
	layer: ["foggyLayer"],
	tier: 2,
	type: "gacha",
	tags: ["black_brown_hair"]
})
new Fumo({
	name: "Atago",
	layer: ["foggyLayer"],
	tier: 3,
	type: "gacha",
	tags: ["black_brown_hair"]
})
new Fumo({
	name: "Kaga",
	layer: ["foggyLayer"],
	tier: 3,
	type: "gacha",
	tags: ["white_silver_hair"]
})
new Fumo({
	name: "Shimakaze",
	layer: ["foggyLayer"],
	tier: 5,
	type: "gacha",
	tags: ["white_silver_hair"]
})

new Fumo({
	name: "Baltimore",
	layer: ["globeLayer"],
	tier: 3,
	type: "gacha",
	tags: ["black_brown_hair"]
})
new Fumo({
	name: "Bremerton",
	layer: ["globeLayer"],
	tier: 3,
	type: "gacha",
	tags: ["pink_hair"]
})
new Fumo({
	name: "New_Jersey",
	layer: ["globeLayer"],
	tier: 5,
	type: "gacha",
	tags: ["blue_purple_magenta_hair", "rei_knows"]
})

new Fumo({
	name: "Noshiro",
	layer: ["cactusLayer"],
	tier: 3,
	type: "gacha",
	tags: ["black_brown_hair"]
})
new Fumo({
	name: "Scarlet",
	layer: ["cactusLayer"],
	tier: 4,
	type: "gacha",
	tags: ["white_silver_hair"]
})
new Fumo({
	name: "Modernia",
	layer: ["cactusLayer"],
	tier: 5,
	type: "gacha",
	tags: ["white_silver_hair"]
})

new Fumo({
	name: "China_Kuramoto",
	layer: ["dirtLayer","dirtLayer2","dirtLayer3"],
	tier: 2,
	type: "gacha",
	tags: ["white_silver_hair"]
})
new Fumo({
	name: "Mao_Arimura",
	layer: ["dirtLayer","dirtLayer2","dirtLayer3"],
	tier: 3,
	type: "gacha",
	tags: ["pink_hair"]
})

new Fumo({
	name: "Sumika_Shiun",
	layer: ["giftLayer"],
	tier: 1,
	type: "gacha",
	tags: ["blonde_hair"]
})
new Fumo({
	name: "Red_Hood",
	layer: ["giftLayer"],
	tier: 2,
	type: "gacha",
	tags: ["red_orange_hair"]
})
new Fumo({
	name: "Owari",
	layer: ["giftLayer"],
	tier: 4,
	type: "gacha",
	tags: ["blonde_hair"]
})

new Fumo({
	name: "Shinano",
	layer: ["jimLayer"],
	tier: 5,
	type: "gacha",
	tags: ["white_silver_hair"]
})




new Fumo({
	name: "Adachi_Rei",
	layer: ["sillyLayer"],
	tier: 7,
	type: "music",
	tags: ["red_orange_hair", "rei_knows"]
})
new Fumo({
	name: "Hatsune_Miku",
	layer: ["deepWaterLayer"],
	tier: 5,
	type: "music",
	tags: ["green_hair", "rei_knows"]
})
new Fumo({
	name: "Ikuyo_Kita",
	layer: ["deepWaterLayer"],
	tier: 1,
	type: "music",
	tags: ["red_orange_hair", "rei_knows"]
})
new Fumo({
	name: "Hitori_Gotoh",
	layer: ["deepWaterLayer"],
	tier: 3,
	type: "music",
	tags: ["pink_hair", "rei_knows"]
})
new Fumo({
	name: "Kagamine_Rin",
	layer: ["deepWaterLayer"],
	tier: 4,
	type: "music",
	tags: ["blonde_hair", "rei_knows"]
})
new Fumo({
	name: "Kaito",
	layer: ["borderLayer"],
	tier: 1,
	type: "music",
	tags: ["blue_purple_magenta_hair", "male", "rei_knows"]
})
new Fumo({
	name: "Len_Kagamine",
	layer: ["deepWaterLayer"],
	tier: 4,
	type: "music",
	tags: ["blonde_hair", "male"]
})
new Fumo({
	name: "Meiko",
	layer: ["radioactiveLayer"],
	tier: 1,
	type: "music",
	tags: ["black_brown_hair"]
})
new Fumo({
	name: "Megurine_Luka",
	layer: ["johnLayer"],
	tier: 2,
	type: "music",
	tags: ["pink_hair"]
})
new Fumo({
	name: "Nijika_Ijichi",
	layer: ["deepWaterLayer"],
	tier: 3,
	type: "music",
	tags: ["blonde_hair", "rei_knows"]
})
new Fumo({
	name: "Ryo_Yamada",
	layer: ["deepWaterLayer"],
	tier: 3,
	type: "music",
	tags: ["blue_purple_magenta_hair", "rei_knows"]
})



new Fumo({
	name: "Cirno",
	layer: ["waterLayer","waterLayer2"],
	tier: 1,
	type: "touhou",
	tags: ["blue_purple_magenta_hair", "rei_knows"]
})
new Fumo({
	name: "Daiyousei",
	layer: ["waterLayer","waterLayer2"],
	tier: 1,
	type: "touhou",
	tags: ["green_hair"]
})
new Fumo({
	name: "Kogasa_Tatara",
	layer: ["waterLayer","waterLayer2"],
	tier: 2,
	type: "touhou",
	tags: ["blue_purple_magenta_hair"]
})
new Fumo({
	name: "Seiga_Kaku",
	layer: ["waterLayer","waterLayer2"],
	tier: 3,
	type: "touhou",
	tags: ["blue_purple_magenta_hair"]
})
new Fumo({
	name: "Kaguya_Houraisan",
	layer: ["waterLayer","waterLayer2"],
	tier: 5,
	type: "touhou",
	tags: ["black_brown_hair"]
})

new Fumo({
	name: "Chen",
	layer: ["dirtLayer","dirtLayer2","dirtLayer3"],
	tier: 1,
	type: "touhou",
	tags: ["black_brown_hair", "hat", "rei_knows"]
})
new Fumo({
	name: "Koakuma",
	layer: ["dirtLayer","dirtLayer2","dirtLayer3"],
	tier: 2,
	type: "touhou",
	tags: ["red_orange_hair"]
})

new Fumo({
	name: "Hong_Meiling",
	layer: ["dirtLayer","dirtLayer2","dirtLayer3","chessLayer"],
	tier: 2,
	type: "touhou",
	tags: ["red_orange_hair", "hat"]
})

new Fumo({
	name: "Kasen_Ibaraki",
	layer: ["dirtLayer","dirtLayer2","dirtLayer3"],
	tier: 4,
	type: "touhou",
	tags: ["pink_hair"]
})

new Fumo({
	name: "Clownpiece",
	layer: ["starLayer"],
	tier: 1,
	type: "touhou",
	tags: ["blonde_hair", "hat", "rei_knows"]
})
new Fumo({
	name: "Doremy_Sweet",
	layer: ["starLayer"],
	tier: 2,
	type: "touhou",
	tags: ["blue_purple_magenta_hair", "hat"]
})
new Fumo({
	name: "Sanae_Kochiya",
	layer: ["starLayer"],
	tier: 3,
	type: "touhou",
	tags: ["green_hair"]
})

new Fumo({
	name: "Momiji_Inubashiri",
	layer: ["globeLayer"],
	tier: 1,
	type: "touhou",
	tags: ["white_silver_hair", "hat"]
})
new Fumo({
	name: "Renko_Usami",
	layer: ["globeLayer"],
	tier: 2,
	type: "touhou",
	tags: ["black_brown_hair", "hat"]
})
new Fumo({
	name: "Aya_Shameimaru",
	layer: ["globeLayer"],
	tier: 3,
	type: "touhou",
	tags: ["black_brown_hair", "hat"]
})
new Fumo({
	name: "Suika_Ibuki",
	layer: ["globeLayer"],
	tier: 4,
	type: "touhou",
	tags: ["blonde_hair"]
})
new Fumo({
	name: "Shion_Yorigami",
	layer: ["globeLayer"],
	tier: 3,
	type: "touhou",
	tags: ["blue_purple_magenta_hair"]
})

new Fumo({
	name: "Suwako_Moriya",
	layer: ["brickLayer"],
	tier: 1,
	type: "touhou",
	tags: ["blonde_hair", "hat"]
})
new Fumo({
	name: "Maribel_Hearn",
	layer: ["brickLayer"],
	tier: 2,
	type: "touhou",
	tags: ["blonde_hair", "hat"]
})
new Fumo({
	name: "Yuka_Kazami",
	layer: ["brickLayer"],
	tier: 4,
	type: "touhou",
	tags: ["green_hair"]
})
new Fumo({
	name: "Byakuren_Hijiri",
	layer: ["brickLayer"],
	tier: 5,
	type: "touhou",
	tags: ["blue_purple_magenta_hair"]
})

new Fumo({
	name: "Tsukasa_Kudamaki",
	layer: ["foggyLayer"],
	tier: 2,
	type: "touhou",
	tags: ["blonde_hair", "rei_knows"]
})
new Fumo({
	name: "Patchouli",
	layer: ["foggyLayer", "chessLayer"],
	tier: 4,
	type: "touhou",
	tags: ["blue_purple_magenta_hair", "hat", "rei_knows"]
})
new Fumo({
	name: "Flandre_Scarlet",
	layer: ["foggyLayer"],
	tier: 5,
	type: "touhou",
	tags: ["blonde_hair", "hat"]
})
new Fumo({
	name: "Remilia_Scarlet",
	layer: ["foggyLayer"],
	tier: 5,
	type: "touhou",
	tags: ["blue_purple_magenta_hair", "hat"]
})

new Fumo({
	name: "Rinnosuke",
	layer: ["cactusLayer"],
	tier: 2,
	type: "touhou",
	tags: ["white_silver_hair", "male"]
})
new Fumo({
	name: "Eirin_Yagokoro",
	layer: ["cactusLayer"],
	tier: 4,
	type: "touhou",
	tags: ["white_silver_hair", "hat"]
})
new Fumo({
	name: "Chimata_Tenkyuu",
	layer: ["cactusLayer"],
	tier: 5,
	type: "touhou",
	tags: ["blue_purple_magenta_hair"]
})

new Fumo({
	name: "Nitori_Kawashiro",
	layer: ["johnLayer"],
	tier: 2,
	type: "touhou",
	tags: ["blue_purple_magenta_hair", "hat"]
})
new Fumo({
	name: "Koishi_Komeiji",
	layer: ["jimLayer"],
	tier: 3,
	type: "touhou",
	tags: ["green_hair", "hat"]
})
new Fumo({
	name: "Satori_Komeiji",
	layer: ["fluteLayer"],
	tier: 5,
	type: "touhou",
	tags: ["pink_hair"]
})

new Fumo({
	name: "Alice_Margatroid",
	layer: ["johnLayer"],
	tier: 2,
	type: "touhou",
	tags: ["blonde_hair"]
})
new Fumo({
	name: "Hecatia_Lapislazuli",
	layer: ["johnLayer"],
	tier: 4,
	type: "touhou",
	tags: ["red_orange_hair", "hat"]
})

new Fumo({
	name: "Fujiwara_no_Mokou",
	layer: ["giftLayer"],
	tier: 3,
	type: "touhou",
	tags: ["white_silver_hair"]
})
new Fumo({
	name: "Yuuma_Toutetsu",
	layer: ["giftLayer"],
	tier: 4,
	type: "touhou",
	tags: ["white_silver_hair"]
})

new Fumo({
	name: "Hanyasushin_Keiki",
	layer: ["doorLayer"],
	tier: 2,
	type: "touhou",
	tags: ["blue_purple_magenta_hair", "hat"]
})
new Fumo({
	name: "Yukari_Yakumo",
	layer: ["doorLayer"],
	tier: 3,
	type: "touhou",
	tags: ["blonde_hair", "hat", "rei_knows"]
})
new Fumo({
	name: "Komachi_Onozuka",
	layer: ["doorLayer"],
	tier: 4,
	type: "touhou",
	tags: ["red_orange_hair"]
})
new Fumo({
	name: "Okina_Matara",
	layer: ["doorLayer"],
	tier: 5,
	type: "touhou",
	tags: ["blonde_hair", "hat"]
})

new Fumo({
	name: "Hina_Kagiyama",
	layer: ["chessLayer"],
	tier: 3,
	type: "touhou",
	tags: ["green_hair"]
})

new Fumo({
	name: "Joon_Yorigami",
	layer: ["tvLayer"],
	tier: 1,
	type: "touhou",
	tags: ["red_orange_hair", "hat"]
})
new Fumo({
	name: "Miko",
	layer: ["tvLayer"],
	tier: 4,
	type: "touhou",
	tags: ["blonde_hair"]
})

new Fumo({
	name: "Reisen_Udongein",
	layer: ["nebulaLayer"],
	tier: 1,
	type: "touhou",
	tags: ["blue_purple_magenta_hair"]
})
new Fumo({
	name: "Sagume_Kishin",
	layer: ["nebulaLayer"],
	tier: 3,
	type: "touhou",
	tags: ["white_silver_hair"]
})
new Fumo({
	name: "Nue_Houjuu",
	layer: ["nebulaLayer"],
	tier: 4,
	type: "touhou",
	tags: ["black_brown_hair"]
})
new Fumo({
	name: "Junko",
	layer: ["nebulaLayer"],
	tier: 5,
	type: "touhou",
	tags: ["blonde_hair", "hat"]
})

new Fumo({
	name: "Sakuya_Izayoi",
	layer: ["borderLayer"],
	tier: 2,
	type: "touhou",
	tags: ["white_silver_hair"]
})
new Fumo({
	name: "Parsee_Mizuhashi",
	layer: ["borderLayer"],
	tier: 4,
	type: "touhou",
	tags: ["blonde_hair"]
})

new Fumo({
	name: "Ran_Yakumo",
	layer: ["jimLayer"],
	tier: 1,
	type: "touhou",
	tags: ["blonde_hair", "hat"]
})
new Fumo({
	name: "Minamitsu_Murasa",
	layer: ["jimLayer"],
	tier: 3,
	type: "touhou",
	tags: ["black_brown_hair", "hat"]
})

new Fumo({
	name: "Shikieiki",
	layer: ["cloudLayer", "cloudLayer2"],
	tier: 2,
	type: "touhou",
	tags: ["green_hair", "hat"]
})
new Fumo({
	name: "Marisa_Kirisame",
	layer: ["cloudLayer","cloudLayer2"],
	tier: 3,
	type: "touhou",
	tags: ["blonde_hair", "hat"]
})
new Fumo({
	name: "Reimu_Hakurei",
	layer: ["cloudLayer", "cloudLayer2"],
	tier: 3,
	type: "touhou",
	tags: ["black_brown_hair"]
})
new Fumo({
	name: "Youmu_Konpaku",
	layer: ["cloudLayer", "cloudLayer2"],
	tier: 4,
	type: "touhou",
	tags: ["white_silver_hair"]
})
new Fumo({
	name: "Yuyuko_Saigyouji",
	layer: ["cloudLayer", "cloudLayer2"],
	tier: 5,
	type: "touhou",
	tags: ["pink_hair", "hat", "rei_knows"]
})

new Fumo({
	name: "Kokoro_Hatano",
	layer: ["rockLayer"],
	tier: 3,
	type: "touhou",
	tags: ["pink_hair"]
})

new Fumo({
	name: "Nazrin",
	layer: ["radioactiveLayer"],
	tier: 2,
	type: "touhou",
	tags: ["white_silver_hair"]
})
new Fumo({
	name: "Tenshi_Hinanawi",
	layer: ["radioactiveLayer"],
	tier: 3,
	type: "touhou",
	tags: ["blue_purple_magenta_hair", "hat"]
})
new Fumo({
	name: "Tewi_Inaba",
	layer: ["radioactiveLayer"],
	tier: 4,
	type: "touhou",
	tags: ["black_brown_hair"]
})
new Fumo({
	name: "Utsuho_Reiuzi",
	layer: ["radioactiveLayer"],
	tier: 5,
	type: "touhou",
	tags: ["black_brown_hair"]
})

new Fumo({
	name: "Rumia",
	layer: ["paperLayer"],
	tier: 1,
	type: "touhou",
	tags: ["blonde_hair"]
})
new Fumo({
	name: "Mononobe_no_Futo",
	layer: ["paperLayer"],
	tier: 2,
	type: "touhou",
	tags: ["white_silver_hair", "hat"]
})
new Fumo({
	name: "Seija_Kijin",
	layer: ["paperLayer"],
	tier: 3,
	type: "touhou",
	tags: ["black_brown_hair"]
})
new Fumo({
	name: "Megumu",
	layer: ["paperLayer"],
	tier: 4,
	type: "touhou",
	tags: ["blue_purple_magenta_hair", "hat", "rei_knows"]
})

new Fumo({
	name: "Rin_Kaenbyou",
	layer: ["checkmarkLayer"],
	tier: 4,
	type: "touhou",
	tags: ["red_orange_hair"]
})

new Fumo({
	name: "Hatate_Himekaidou",
	layer: ["paperLayer"],
	tier: 3,
	type: "touhou",
	tags: ["black_brown_hair", "hat"]
})
new Fumo({
	name: "Hisami_Yomotsu",
	layer: ["cactusLayer"],
	tier: 5,
	type: "touhou",
	tags: ["blue_purple_magenta_hair"]
})
new Fumo({
	name: "Kagerou_Imaizumi",
	layer: ["rockLayer"],
	tier: 2,
	type: "touhou",
	tags: ["black_brown_hair"]
})
new Fumo({
	name: "Keine_Kamishirasawa",
	layer: ["chessLayer"],
	tier: 3,
	type: "touhou",
	tags: ["white_silver_hair", "hat"]
})
new Fumo({
	name: "Kutaka_Niwatari",
	layer: ["giftLayer"],
	tier: 2,
	type: "touhou",
	tags: ["blonde_hair"]
})
new Fumo({
	name: "Mystia_Lorelei",
	layer: ["tvLayer"],
	tier: 1,
	type: "touhou",
	tags: ["pink_hair", "hat"]
})
new Fumo({
	name: "Sekibanki",
	layer: ["doorLayer"],
	tier: 2,
	type: "touhou",
	tags: ["red_orange_hair"]
})
new Fumo({
	name: "Usami_Sumireko",
	layer: ["globeLayer"],
	tier: 4,
	type: "touhou",
	tags: ["black_brown_hair", "hat"]
})
new Fumo({
	name: "Wriggle_Nightbug",
	layer: ["dirtLayer", "dirtLayer2", "dirtLayer3"],
	tier: 1,
	type: "touhou",
	tags: ["green_hair"]
})
new Fumo({
	name: "Yachie_Kicchou",
	layer: ["waterLayer", "waterLayer2"],
	tier: 6,
	type: "touhou",
	tags: ["blonde_hair"]
})
new Fumo({
	name: "Utano_Shiratama",
	layer: ["deepWaterLayer"],
	tier: 2,
	type: "music",
	tags: ["blonde_hair"]
})
new Fumo({
	name: "Chapayev",
	layer: ["waterLayer", "waterLayer2"],
	tier: 2,
	type: "gacha",
	tags: ["blue_purple_magenta_hair", "hat"]
})
new Fumo({
	name: "Kearsarge",
	layer: ["waterLayer", "waterLayer2"],
	tier: 4,
	type: "gacha",
	tags: ["white_silver_hair"]
})
new Fumo({
	name: "Unzen",
	layer: ["waterLayer", "waterLayer2"],
	tier: 3,
	type: "gacha",
	tags: ["white_silver_hair"]
})
new Fumo({
	name: "Hindenburg",
	layer: ["cloudLayer", "cloudLayer2"],
	tier: 5,
	type: "gacha",
	tags: ["red_orange_hair"]
})
new Fumo({
	name: "Ulrich",
	layer: ["borderLayer"],
	tier: 3,
	type: "gacha",
	tags: ["black_brown_hair"]
})
new Fumo({
	name: "Shinji_Ikari",
	layer: ["borderLayer"],
	tier: 1,
	type: "gacha",
	tags: ["black_brown_hair", "male"]
})
new Fumo({
	name: "Asuka_Langley",
	layer: ["checkmarkLayer"],
	tier: 3,
	type: "gacha",
	tags: ["red_orange_hair"]
})
new Fumo({
	name: "Mari_Makinami",
	layer: ["chessLayer"],
	tier: 2,
	type: "gacha",
	tags: ["black_brown_hair"]
})
new Fumo({
	name: "Rei_Ayanami",
	layer: ["unknownLayer"],
	tier: 7,
	type: "gacha",
	tags: ["blue_purple_magenta_hair", "rei_knows"]
})
new Fumo({
	name: "Kaworu_Nagisa",
	layer: ["nebulaLayer"],
	tier: 5,
	type: "gacha",
	tags: ["white_silver_hair", "male"]
})
new Fumo({
	name: "Ruby_Rose",
	layer: ["dirtLayer", "dirtLayer2", "dirtLayer3"],
	tier: 2,
	type: "gacha",
	tags: ["black_brown_hair"]
})
new Fumo({
	name: "Weiss_Schnee",
	layer: ["cloudLayer", "cloudLayer2"],
	tier: 3,
	type: "gacha",
	tags: ["white_silver_hair"]
})
new Fumo({
	name: "Blake_Belladonna",
	layer: ["doorLayer"],
	tier: 3,
	type: "gacha",
	tags: ["black_brown_hair"]
})
new Fumo({
	name: "Yang_Xiao_Long",
	layer: ["cactusLayer"],
	tier: 4,
	type: "gacha",
	tags: ["blonde_hair"]
})
new Fumo({
	name: "Sayori",
	layer: ["paperLayer"],
	tier: 1,
	type: "gacha",
	tags: ["red_orange_hair", "rei_knows"]
})
new Fumo({
	name: "Natsuki",
	layer: ["paperLayer"],
	tier: 2,
	type: "gacha",
	tags: ["pink_hair", "rei_knows"]
})
new Fumo({
	name: "Yuri",
	layer: ["paperLayer"],
	tier: 3,
	type: "gacha",
	tags: ["blue_purple_magenta_hair", "rei_knows"]
})
new Fumo({
	name: "Monika",
	layer: ["paperLayer"],
	tier: 6,
	type: "gacha",
	tags: ["red_orange_hair", "rei_knows"]
})
new Fumo({
	name: "Makoto",
	layer: ["globeLayer"],
	tier: 1,
	type: "gacha",
	tags: ["black_brown_hair", "male"]
})
new Fumo({
	name: "Kotonoha",
	layer: ["giftLayer"],
	tier: 3,
	type: "gacha",
	tags: ["black_brown_hair"]
})
new Fumo({
	name: "Sekai",
	layer: ["brickLayer"],
	tier: 4,
	type: "gacha",
	tags: ["black_brown_hair"]
})
new Fumo({
	name: "Special_Week",
	layer: ["dirtLayer", "dirtLayer2", "dirtLayer3"],
	tier: 1,
	type: "gacha",
	tags: ["black_brown_hair"]
})
new Fumo({
	name: "Grass_Wonder",
	layer: ["dirtLayer", "dirtLayer2", "dirtLayer3"],
	tier: 2,
	type: "gacha",
	tags: ["black_brown_hair"]
})
new Fumo({
	name: "Silence_Suzuka",
	layer: ["cactusLayer"],
	tier: 2,
	type: "gacha",
	tags: ["red_orange_hair"]
})
new Fumo({
	name: "El_Condor_Pasa",
	layer: ["cloudLayer", "cloudLayer2"],
	tier: 3,
	type: "gacha",
	tags: ["black_brown_hair"]
})
new Fumo({
	name: "Manhattan_Cafe",
	layer: ["globeLayer"],
	tier: 3,
	type: "gacha",
	tags: ["black_brown_hair", "rei_knows"]
})
new Fumo({
	name: "Agnes_Tachyon",
	layer: ["radioactiveLayer"],
	tier: 4,
	type: "gacha",
	tags: ["black_brown_hair", "rei_knows"]
})
new Fumo({
	name: "Ushiromiya_Battler",
	layer: ["chessLayer"],
	tier: 2,
	type: "gacha",
	tags: ["red_orange_hair", "male"]
})
new Fumo({
	name: "Beatrice",
	layer: ["foggyLayer"],
	tier: 5,
	type: "gacha",
	tags: ["blonde_hair"]
})
new Fumo({
	name: "Jill",
	layer: ["globeLayer"],
	tier: 2,
	type: "gacha",
	tags: ["blue_purple_magenta_hair"]
})
new Fumo({
	name: "Dana",
	layer: ["brickLayer"],
	tier: 3,
	type: "gacha",
	tags: ["white_silver_hair"]
})
new Fumo({
	name: "Dorothy_Haze",
	layer: ["tvLayer"],
	tier: 4,
	type: "gacha",
	tags: ["pink_hair"]
})
new Fumo({
	name: "Amechan",
	layer: ["tvLayer"],
	tier: 2,
	type: "music",
	tags: ["black_brown_hair", "rei_knows"]
})
new Fumo({
	name: "KAngel",
	layer: ["tvLayer"],
	tier: 4,
	type: "music",
	tags: ["blonde_hair", "pink_hair", "blue_purple_magenta_hair", "rei_knows"]
})
new Fumo({
	name: "Ichihime",
	layer: ["giftLayer"],
	tier: 2,
	type: "gacha",
	tags: ["black_brown_hair"]
})
new Fumo({
	name: "Yuzu",
	layer: ["giftLayer"],
	tier: 3,
	type: "gacha",
	tags: ["green_hair", "hat"]
})
new Fumo({
	name: "Misaki_Tobisawa",
	layer: ["cloudLayer", "cloudLayer2"],
	tier: 3,
	type: "gacha",
	tags: ["black_brown_hair"]
})
new Fumo({
	name: "Empress",
	layer: ["starLayer"],
	tier: 5,
	type: "gacha",
	tags: ["black_brown_hair"]
})
new Fumo({
	name: "Femme_Soule",
	layer: ["nebulaLayer"],
	tier: 4,
	type: "gacha",
	tags: ["pink_hair", "rei_knows"]
})
new Fumo({
	name: "Kaoruko_Waguri",
	layer: ["giftLayer"],
	tier: 2,
	type: "gacha",
	tags: ["black_brown_hair"]
})
new Fumo({
	name: "Nobeta",
	layer: ["foggyLayer"],
	tier: 3,
	type: "gacha",
	tags: ["blonde_hair", "hat"]
})
new Fumo({
	name: "Mita",
	layer: ["doorLayer"],
	tier: 5,
	type: "gacha",
	tags: ["blue_purple_magenta_hair", "rei_knows"]
})
new Fumo({
	name: "Marin_Kitagawa",
	layer: ["globeLayer"],
	tier: 2,
	type: "gacha",
	tags: ["blonde_hair"]
})
new Fumo({
	name: "Amico",
	layer: ["brickLayer"],
	tier: 1,
	type: "gacha",
	tags: ["red_orange_hair"]
})
new Fumo({
	name: "Mai_Sakurajima",
	layer: ["rockLayer"],
	tier: 4,
	type: "gacha",
	tags: ["black_brown_hair"]
})
new Fumo({
	name: "Saya",
	layer: ["checkmarkLayer"],
	tier: 6,
	type: "gacha",
	tags: ["green_hair"]
})
new Fumo({
	name: "Kukuru_Yato",
	layer: ["chessLayer"],
	tier: 2,
	type: "gacha",
	tags: ["pink_hair"]
})
new Fumo({
	name: "Yuki_Minakami",
	layer: ["rockLayer"],
	tier: 5,
	type: "gacha",
	tags: ["black_brown_hair"]
})
new Fumo({
	name: "Sora_Kasugano",
	layer: ["cloudLayer", "cloudLayer2"],
	tier: 3,
	type: "gacha",
	tags: ["white_silver_hair"]
})
