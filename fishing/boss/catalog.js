// Boss-only card values. The fishing encounter has its own catalogue.
const ESCAPE_CATALOG = {
  "cards": [
    {
      "id": "rustyHook",
      "name": "Rusty Hook",
      "type": "Attack",
      "cost": 1,
      "copies": 4,
      "effect": {
        "fatigue": 3,
        "lineDamage": 2
      }
    },
    {
      "id": "putridOffering",
      "name": "Putrid Offering",
      "type": "Defense",
      "cost": 1,
      "copies": 2,
      "effect": {
        "patience": 2,
        "repeatAtCells": 8,
        "repeatPatience": 1
      }
    },
    {
      "id": "bloodKnot",
      "name": "Blood Knot",
      "type": "Utility",
      "cost": 2,
      "copies": 2,
      "effect": {
        "repair": 4
      }
    },
    {
      "id": "sprat",
      "name": "Sprat",
      "type": "Curse",
      "cost": null,
      "shape": [
        [
          0,
          0
        ]
      ],
      "effect": {
        "unplayable": true,
        "lockedInHold": true
      }
    },
    {
      "id": "herring",
      "name": "Herring",
      "type": "Utility",
      "cost": 1,
      "shape": [
        [
          0,
          0
        ],
        [
          1,
          0
        ]
      ],
      "effect": {
        "draw": 1,
        "patience": 1
      }
    },
    {
      "id": "seaBass",
      "name": "Sea Bass",
      "type": "Utility",
      "cost": 1,
      "shape": [
        [
          0,
          0
        ],
        [
          0,
          1
        ],
        [
          1,
          1
        ]
      ],
      "effect": {
        "repair": 2
      }
    },
    {
      "id": "turbot",
      "name": "Turbot",
      "type": "Attack",
      "cost": 2,
      "shape": [
        [
          0,
          0
        ],
        [
          1,
          0
        ],
        [
          0,
          1
        ],
        [
          1,
          1
        ]
      ],
      "effect": {
        "fatigue": 4,
        "fullLineFatigue": 8
      }
    },
    {
      "id": "morayEel",
      "name": "Moray Eel",
      "type": "Defense",
      "cost": 1,
      "shape": [
        [
          0,
          0
        ],
        [
          1,
          0
        ],
        [
          1,
          1
        ],
        [
          2,
          1
        ]
      ],
      "effect": {
        "guard": 4,
        "drawOnBlock": 1
      }
    },
    {
      "id": "rockfish",
      "name": "Rockfish",
      "type": "Attack",
      "cost": 2,
      "shape": [
        [
          0,
          0
        ],
        [
          1,
          0
        ],
        [
          0,
          1
        ],
        [
          1,
          1
        ]
      ],
      "effect": {
        "fatigue": 9,
        "patience": -2
      }
    },
    {
      "id": "tarpon",
      "name": "Tarpon",
      "type": "Defense",
      "cost": 1,
      "shape": [
        [
          0,
          0
        ],
        [
          1,
          0
        ],
        [
          2,
          0
        ]
      ],
      "effect": {
        "sharedGuard": 4
      }
    },
    {
      "id": "schoolOfSprats",
      "name": "School of Sprats",
      "type": "Utility",
      "cost": 0,
      "shape": [
        [
          0,
          0
        ],
        [
          1,
          1
        ]
      ],
      "effect": {
        "discardCopies": 1,
        "skipCopyAfterRepair": true,
        "pushWithSprat": 2,
        "lineDamage": 1,
        "draw": 2
      }
    },
    {
      "id": "coldMark",
      "name": "Cold Mark",
      "type": "Curse",
      "cost": null,
      "effect": {
        "firstAttackLineLoss": 1,
        "unplayable": true
      }
    },
    {
      "id": "theLastCount",
      "name": "The Last Count",
      "type": "Curse",
      "cost": 1,
      "effect": {
        "endTurnPatienceLoss": 1,
        "unplayable": false
      }
    },
    {
      "id": "saltInTheReel",
      "name": "Salt in the Reel",
      "type": "Curse",
      "cost": null,
      "effect": {
        "repairPenalty": 1,
        "unplayable": true
      }
    },
    {
      "id": "whisperingStone",
      "name": "Whispering Stone",
      "type": "Utility",
      "cost": 1,
      "effect": {
        "stoneRate": 3
      }
    }
  ],
  "endings": {
    "death": [
      {
        "shot": "naufrage",
        "speaker": "",
        "text": "You drowned. Your ship never reached port."
      }
    ],
    "return": [
      {
        "shot": "quai",
        "speaker": "The stranger",
        "text": "“My offer stands, Captain. Come back with a full hold.”"
      }
    ],
    "perfect": [
      {
        "shot": "ressac",
        "speaker": "",
        "text": "The tide rolls a swollen body onto the sand."
      },
      {
        "shot": "manche",
        "speaker": "",
        "text": "Your first mate. You’d know those three red stitches anywhere."
      },
      {
        "shot": "marche",
        "speaker": "The stranger",
        "text": "“Shall I bring the others ashore? One more full hold, Captain.”"
      }
    ]
  },
  "bossIntents": {
    "tow": {
      "drawLoss": 2
    },
    "rip": {
      "contact": 6
    }
  },
  "bossWake": {
    "threshold": 4,
    "cap": 4
  }
};
if (typeof module !== 'undefined') module.exports = ESCAPE_CATALOG;
