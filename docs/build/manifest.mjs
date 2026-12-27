export default {
  "release": "9a81f738710e4caf",
  "versions": {
    "rvss": "vsa2k2hmm-d22seg-e1",
    "brainvss": "v24-ka-c24-slim",
    "lexicon": "930d8145ba5d7e044c7286ac5d0b50d40a9abaaf",
    "stations": "webmeet-2026-11-27"
  },
  "files": {
    "nlu/rvss.zip": {
      "bytes": 38457565,
      "sha256": "23342f01014c631b3e9fc6275711ea44344f70e47f6b5e6bf7aa76facdc66f1c"
    },
    "nlu/brainvss.zip": {
      "bytes": 60699114,
      "sha256": "b145a57364fbc378f12bbe2861d62e32f1d75d37da9cd402d70fa0d2cfc8352c"
    },
    "nlu/soplang-nlu-assets.zip": {
      "bytes": 3639984,
      "sha256": "b6a18e9725970ffa486ee6e0ad4d134ecef7cb278151b287a2fd7181092029a3"
    },
    "nlu/soplang-nlu.mjs": {
      "bytes": 602008,
      "sha256": "ddde3b428b091194184831e08c8bc114fccc3c7b48f0b3c2f07bbb3812999b77"
    },
    "spell/spell-assets.zip": {
      "bytes": 4281072,
      "sha256": "a5b3f250a49a75e4286286267a9428a7e092adf4d45f1cb98974bf5d619026a5"
    },
    "spell/symbolic-spell.mjs": {
      "bytes": 107464,
      "sha256": "c07a6a411e0e83059309bfd6145287226190ef2fde2d4887b8202f6b05ab3274"
    }
  },
  "active": {
    "toolVSS": {
      "name": "twice-toolVSS-bab9d03d9ab6",
      "mode": "toolVSS",
      "arm": "typed",
      "variant": "twice",
      "dataset": "81581fa9db303cf9aa3bcd11f65fd27e3c84208e93100ca1f06db6d0e934f648",
      "joint": {
        "arm": "frozen",
        "version": "starts162",
        "positions": 4096,
        "settings": "interview.json",
        "sourceMenu": "27c25146270d86f22a2ce1cbd847dc49761b1e277edfd6a4e2f98a85d8292ca5",
        "reader": {
          "model": "23342f01014c631b3e9fc6275711ea44344f70e47f6b5e6bf7aa76facdc66f1c",
          "bundle": "fff88f4ea3746113fedeb16c1ca172fa964ee07f9ab5f077f0193eaa730e5fa9"
        },
        "inputCondition": "input4",
        "sourceOrder": true,
        "nominalSpans": true,
        "acknowledgement": true,
        "composeKnowledge": true,
        "partialResults": true,
        "discussionFocus": true,
        "parameterRules": {
          "name": "whole",
          "arrow": true,
          "pairs": true,
          "property": true,
          "size": true,
          "lookup": true,
          "delete": true,
          "layout": true,
          "series": true,
          "clear": true,
          "negation": true
        },
        "reusePrefix": false,
        "partition": {
          "name": "cutter-r3.json",
          "sources": {
            "tools/simulation/boundary92/features.mjs": "9d126bcd4408e2c4fda64f8424f7fe0fbba029fd78c29c9235dbc4a5cd195b1a",
            "tools/simulation/boundary92/scorer.mjs": "4cf167a5a1fb03df394cd154ba94c49c299c673b84273a1d87f34a6d30c5e98e",
            "tests/lineage/simulation/starts162/cutter-r3.json": "44b13ed0f1eb5cb989352343c4101e8b274f79980e103610d9f9457814e8382c"
          }
        },
        "referenceSearch": "place111",
        "trainingReader": {
          "model": "23342f01014c631b3e9fc6275711ea44344f70e47f6b5e6bf7aa76facdc66f1c",
          "bundle": "0ebcc5f74057f06b59b13b179a419dd2e52aab478b070652a4f1ce0e428cd93e"
        },
        "execution": 20,
        "terms": "profile-terms-rvss.json",
        "links": "profile-links-interview.json"
      },
      "label": "toolVSS · 6.0.178 · cutter-r3 · place111",
      "bytes": 2397264,
      "sha256": "bab9d03d9ab6b1360772a9318b685aa159adcde603eba039e1ef1a54251f4e9e"
    },
    "wireVSS": {
      "name": "twice-wireVSS-596a89a0a114",
      "mode": "wireVSS",
      "arm": "typed",
      "variant": "twice",
      "dataset": "81581fa9db303cf9aa3bcd11f65fd27e3c84208e93100ca1f06db6d0e934f648",
      "joint": {
        "arm": "frozen",
        "version": "starts162",
        "positions": 4096,
        "settings": "interview.json",
        "sourceMenu": "27c25146270d86f22a2ce1cbd847dc49761b1e277edfd6a4e2f98a85d8292ca5",
        "reader": {
          "model": "23342f01014c631b3e9fc6275711ea44344f70e47f6b5e6bf7aa76facdc66f1c",
          "bundle": "fff88f4ea3746113fedeb16c1ca172fa964ee07f9ab5f077f0193eaa730e5fa9"
        },
        "inputCondition": "input4",
        "sourceOrder": true,
        "nominalSpans": true,
        "acknowledgement": true,
        "composeKnowledge": true,
        "partialResults": true,
        "discussionFocus": true,
        "parameterRules": {
          "name": "whole",
          "arrow": true,
          "pairs": true,
          "property": true,
          "size": true,
          "lookup": true,
          "delete": true,
          "layout": true,
          "series": true,
          "clear": true,
          "negation": true
        },
        "reusePrefix": false,
        "partition": {
          "name": "cutter-r3.json",
          "sources": {
            "tools/simulation/boundary92/features.mjs": "9d126bcd4408e2c4fda64f8424f7fe0fbba029fd78c29c9235dbc4a5cd195b1a",
            "tools/simulation/boundary92/scorer.mjs": "4cf167a5a1fb03df394cd154ba94c49c299c673b84273a1d87f34a6d30c5e98e",
            "tests/lineage/simulation/starts162/cutter-r3.json": "44b13ed0f1eb5cb989352343c4101e8b274f79980e103610d9f9457814e8382c"
          }
        },
        "referenceSearch": "place111",
        "trainingReader": {
          "model": "23342f01014c631b3e9fc6275711ea44344f70e47f6b5e6bf7aa76facdc66f1c",
          "bundle": "0ebcc5f74057f06b59b13b179a419dd2e52aab478b070652a4f1ce0e428cd93e"
        },
        "execution": 20,
        "terms": "profile-terms-rvss.json",
        "links": "profile-links-interview.json"
      },
      "label": "wireVSS · 6.0.178 · cutter-r3 · place111",
      "bytes": 3677745,
      "sha256": "596a89a0a11468824915410b1b29bd84b4a35633be88fd56728f1d6d024d9643"
    }
  },
  "gemma": null,
  "drawing": "Chat + diagram",
  "sizes": {
    "cutter-r3.json": 129806,
    "profile-terms-rvss.json": 119033,
    "profile-links-interview.json": 4069
  }
}
