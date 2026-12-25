import {room,rock,lava,rain,swap,lever,seal} from './builders.ts'

// The paired shrines double as a checkpoint. Each bell sits in its own
// elemental pool, so the couriers split again after exchanging powers.
export const belfry=room('The Drowned Belfry',0,22,
 [[68,660],[1212,660]],[[832,170],[448,170]],'swap+west+east',
 rock(0,660,345),lava(118,660,169),rock(935,660,345),rain(993,660,169),
 rock(375,590,100),rock(805,590,100),
 rock(510,520,260),swap(565,520),swap(715,520),
 rock(350,450,115),rock(815,450,115),
 rock(105,380,200),rain(121,380,168),lever(205,380,'west'),
 rock(975,380,200),lava(991,380,168),lever(1075,380,'east'),
 rock(15,310,140),rock(1125,310,140),
 rock(200,240,115),rock(965,240,115),
 rock(365,170,165),rock(750,170,165),
 seal(72,251),seal(1208,251))
