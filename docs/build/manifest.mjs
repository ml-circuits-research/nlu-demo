export default {
  "release": "ac1da401100a53bf",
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
      "name": "twice-toolVSS-60b32da11e7c",
      "mode": "toolVSS",
      "arm": "typed",
      "variant": "twice",
      "dataset": "6912ad40e3f93afe7bb16096ef3cff8db8a466b679246fe54b762229ad44b390",
      "joint": {
        "arm": "frozen",
        "settings": "interview.json",
        "sourceMenu": "27c25146270d86f22a2ce1cbd847dc49761b1e277edfd6a4e2f98a85d8292ca5",
        "positions": 4096,
        "version": "joint100"
      },
      "label": "toolVSS · joint100",
      "bytes": 3803671,
      "sha256": "60b32da11e7cbb616bee0dc7c2d5133bcf1d92673663892a40dbb615b0676189"
    },
    "wireVSS": {
      "name": "twice-wireVSS-850429283a01",
      "mode": "wireVSS",
      "arm": "typed",
      "variant": "twice",
      "dataset": "3d28ebd6e653fa402a98ebd0df70f3391049d240884c293cdcb724beb066e043",
      "joint": {
        "arm": "frozen",
        "version": "repair112",
        "positions": 4096,
        "settings": "interview.json",
        "sourceMenu": "27c25146270d86f22a2ce1cbd847dc49761b1e277edfd6a4e2f98a85d8292ca5",
        "reader": {
          "model": "23342f01014c631b3e9fc6275711ea44344f70e47f6b5e6bf7aa76facdc66f1c",
          "bundle": "99f4299344f3ea0e0e6b2a2d0281fd89b3b63afa6a4c730821d89e3f30143a0e"
        },
        "inputCondition": "input4",
        "sourceOrder": true,
        "nominalSpans": true,
        "acknowledgement": true,
        "composeKnowledge": true,
        "partialResults": true,
        "discussionFocus": true,
        "parameterRules": {
          "name": true,
          "property": true,
          "arrow": true,
          "size": true,
          "lookup": true
        },
        "reusePrefix": false,
        "partition": {
          "name": "boundary92",
          "sources": {
            "tools/simulation/boundary92/features.mjs": "9d126bcd4408e2c4fda64f8424f7fe0fbba029fd78c29c9235dbc4a5cd195b1a",
            "tools/simulation/boundary92/scorer.mjs": "4cf167a5a1fb03df394cd154ba94c49c299c673b84273a1d87f34a6d30c5e98e",
            "tests/lineage/simulation/boundary92/inputs.json": "a78ada291ea89591693049d09127bb4a4b4eed39f077cd69588891eb8a9b55ca",
            "tests/lineage/simulation/boundary92/fit.json": "6a131ff8157e1066ca85edf592b90b7d6abafbc8820aae7693d7bb8ff562077a",
            "tests/lineage/simulation/boundary92/weights.json": "d16d359fa8569e2b86201633a0e8dcba3a66e1eb3d1d42e3d782c33843ee5dde"
          }
        },
        "referenceSearch": "place111",
        "trainingReader": {
          "model": "23342f01014c631b3e9fc6275711ea44344f70e47f6b5e6bf7aa76facdc66f1c",
          "bundle": "0ebcc5f74057f06b59b13b179a419dd2e52aab478b070652a4f1ce0e428cd93e"
        }
      },
      "label": "wireVSS · repair112 · boundary92 · place111",
      "bytes": 6859536,
      "sha256": "850429283a01207bc0bfbac30364a723a9b910ab122e565f413335e5e8368a1b"
    }
  },
  "gemma": null,
  "drawing": "Chat + diagram"
}
