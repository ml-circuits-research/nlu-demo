export default {
  "release": "b2b4d731dc880f8b",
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
      "sha256": "e83aa2446c687d3d0698e033b532aa622be4de35b56363da8324d0412ffe437c",
      "bytes": 108150
    },
    "gemma/model.json": {
      "sha256": "89adf08e79ebb3f329084ec3608af0d428c03169a81fcca70f23e1f8f6831eb8",
      "bytes": 3522
    },
    "gemma/wllama.mjs": {
      "sha256": "2ecbe275d43cfcfb853d431dc4a988bfb39252410b4d647f51db867aa7d117c7",
      "bytes": 117737
    },
    "gemma/wllama.wasm": {
      "sha256": "4479bbad00e1d88b434c846313ceac3e47b4fb96107e691546e78ea3d99f62f5",
      "bytes": 10126184
    },
    "gemma/toolLLM-01.part": {
      "sha256": "665db39be944e8a4f68ebaf48e004920ebc4bda7fd2137e75e87d2ad6e9c133c",
      "bytes": 48000000
    },
    "gemma/toolLLM-02.part": {
      "sha256": "b79366c4b7a46848d7902111ae2e01e48081caf03f610a9ca0b0495ebe1fb188",
      "bytes": 48000000
    },
    "gemma/toolLLM-03.part": {
      "sha256": "d6c4d61ce717168796e3c003d26e94a2092d1f8409c7966886c4edf300593b88",
      "bytes": 48000000
    },
    "gemma/toolLLM-04.part": {
      "sha256": "abd161b9be00a138912f1f50b56989b7abb9e05397f199392f37450eb325191d",
      "bytes": 48000000
    },
    "gemma/toolLLM-05.part": {
      "sha256": "977ecacf123119a25cc5d7368a2c3df32c90b59542fab247291502694370d6a4",
      "bytes": 48000000
    },
    "gemma/toolLLM-06.part": {
      "sha256": "0397bfbb9c3c33fa9fa2878fecabffe5342447783d1ecb135a9a6b846697db62",
      "bytes": 48000000
    },
    "gemma/toolLLM-07.part": {
      "sha256": "93a7b0c908b9e791e5a7afdd5a3bc016d206ca735d3c0b1897d907e41cd5cf05",
      "bytes": 3557792
    }
  },
  "active": {
    "textVSA": {
      "name": "twice-textVSA-aae3c58968ae",
      "mode": "textVSA",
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
          "name": true,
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
        "links": "profile-links-interview.json",
        "shown": "shown-words-09e293b8586c.json",
        "courtesy": true,
        "syntacticChunker": {
          "file": "nlu/chunker-i8.sc.gz",
          "sha256": "cd2d8b473b8488cc2bf675a1673be5f37fc82f92ca3d7edfc22f5471896ff2cf",
          "bytes": 9108662
        }
      },
      "label": "textVSA · 6.11.190 · syntacticChunker · place111",
      "bytes": 10025562,
      "sha256": "aae3c58968aedd856dbc5b4161c6eabc93e1a0283fc6851aa645dfa1c1707d06"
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
          "name": true,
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
      "label": "wireVSS · 6.11.190 · cutter-r3 · place111",
      "bytes": 3677745,
      "sha256": "596a89a0a11468824915410b1b29bd84b4a35633be88fd56728f1d6d024d9643"
    },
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
          "name": true,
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
      "label": "toolVSS · 6.11.190 · cutter-r3 · place111",
      "bytes": 2397264,
      "sha256": "bab9d03d9ab6b1360772a9318b685aa159adcde603eba039e1ef1a54251f4e9e"
    },
    "toolLLM": {
      "name": "toolLLM",
      "mode": "toolLLM",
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
          "name": true,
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
        "links": "profile-links-interview.json",
        "syntacticChunker": {
          "file": "nlu/chunker-i8.sc.gz",
          "sha256": "cd2d8b473b8488cc2bf675a1673be5f37fc82f92ca3d7edfc22f5471896ff2cf",
          "bytes": 9108662
        }
      },
      "label": "toolLLM · FunctionGemma 270M · 6.11.190 · syntacticChunker",
      "bytes": 291557792,
      "sha256": "6c3f2c22b4ce7ab581298c80f77e377fa2ad454b02fd4c28170827084ce47e0f"
    }
  },
  "gemma": {
    "name": "toolLLM · modified FunctionGemma 270M",
    "menu": "81581fa9db303cf9aa3bcd11f65fd27e3c84208e93100ca1f06db6d0e934f648",
    "execution": 20,
    "bytes": 291557792,
    "sha256": "6c3f2c22b4ce7ab581298c80f77e377fa2ad454b02fd4c28170827084ce47e0f",
    "limits": {
      "languageTokens": 4096,
      "programTokens": 160
    },
    "opening": "<start_of_turn>developer\nYou are a model that can do function calling with the following functions\ndialog_ask(address)\ndialog_owner(subject)\ndialog_pending()\ndialog_pick(choice)\ndialog_reply(choice)\ndialog_report(finding)\ndialog_resolve(mention)\ndraw_all()\ndraw_arrow(from,to)\ndraw_ask(problem)\ndraw_ask_link(problem,anchor)\ndraw_at(target,x,y)\ndraw_bar(label,amount)\ndraw_bend(edge,direction,distance)\ndraw_cancel()\ndraw_clear()\ndraw_clear_chart()\ndraw_complete_link(choice)\ndraw_copy(target)\ndraw_count(kind)\ndraw_delete(target)\ndraw_dimensions(target,width,height)\ndraw_examples()\ndraw_explain()\ndraw_export()\ndraw_find(query)\ndraw_group(members,name)\ndraw_help()\ndraw_include(selection,member)\ndraw_inspect(target)\ndraw_inventory()\ndraw_layout(members,axis)\ndraw_move(target,position)\ndraw_node(name)\ndraw_pair(first,second)\ndraw_place(target,relation,anchor)\ndraw_reconnect(edge,start)\ndraw_redirect(edge,to)\ndraw_redo()\ndraw_remove(target)\ndraw_rename(target,name)\ndraw_reset()\ndraw_reverse(edge)\ndraw_scale(target,direction)\ndraw_select(target)\ndraw_set(target,property,value)\ndraw_shape(shape)\ndraw_shift(target,direction,distance)\ndraw_stretch(target,change,distance)\ndraw_swap(target,other)\ndraw_undo()\ndraw_ungroup(target)\nframe_link(parent,relation,role,kind)\nframe_find(field,value)\nframe_set(subject,field,act,value)\nframe_lookup(subject,field)\nframe_confirm(subject,field,value)\nframe_address(subject,field)\nframe_update(address,act,value)\nframe_get(address)\nframe_inverse(field,value)\nframe_related(subject,relation,direction)\nidentity_also(subject,parent,role)\nidentity_except(choice)\nknowledge_find(query,source)\nknowledge_get(batch,field,direction)\nprofile_observe(axis,score,source)\nprofile_infer(axis,score)\nprofile_retract(observation)\nprofile_ask(action)\nprofile_close(question,status)\ndraw_links(members)\ndraw_sketch(subject)\ndraw_discussion()<end_of_turn>\n",
    "runtime": {
      "name": "wllama.wasm",
      "sha256": "4479bbad00e1d88b434c846313ceac3e47b4fb96107e691546e78ea3d99f62f5"
    },
    "parts": [
      {
        "name": "toolLLM-01.part",
        "sha256": "665db39be944e8a4f68ebaf48e004920ebc4bda7fd2137e75e87d2ad6e9c133c",
        "bytes": 48000000
      },
      {
        "name": "toolLLM-02.part",
        "sha256": "b79366c4b7a46848d7902111ae2e01e48081caf03f610a9ca0b0495ebe1fb188",
        "bytes": 48000000
      },
      {
        "name": "toolLLM-03.part",
        "sha256": "d6c4d61ce717168796e3c003d26e94a2092d1f8409c7966886c4edf300593b88",
        "bytes": 48000000
      },
      {
        "name": "toolLLM-04.part",
        "sha256": "abd161b9be00a138912f1f50b56989b7abb9e05397f199392f37450eb325191d",
        "bytes": 48000000
      },
      {
        "name": "toolLLM-05.part",
        "sha256": "977ecacf123119a25cc5d7368a2c3df32c90b59542fab247291502694370d6a4",
        "bytes": 48000000
      },
      {
        "name": "toolLLM-06.part",
        "sha256": "0397bfbb9c3c33fa9fa2878fecabffe5342447783d1ecb135a9a6b846697db62",
        "bytes": 48000000
      },
      {
        "name": "toolLLM-07.part",
        "sha256": "93a7b0c908b9e791e5a7afdd5a3bc016d206ca735d3c0b1897d907e41cd5cf05",
        "bytes": 3557792
      }
    ]
  },
  "drawing": "Chat + diagram",
  "apiChunker": {
    "file": "nlu/chunker-i8.sc.gz",
    "sha256": "cd2d8b473b8488cc2bf675a1673be5f37fc82f92ca3d7edfc22f5471896ff2cf",
    "bytes": 9108662
  },
  "smallTalk": {
    "name": "twice-smallTalk-ae3ef9dbfd82",
    "file": "twice-smallTalk-ae3ef9dbfd82.zip",
    "sha256": "ae3ef9dbfd8218aeb1944afa6dfe84616886b3b583c0a7798a05785c5da30ff7",
    "bytes": 4204025,
    "dataset": "78eb0c31847afb151e076d5f733351c68558e85088afc210a92611fcc67d297c",
    "labels": "smalltalk-labels.json",
    "axes": "smalltalk-axes.json"
  },
  "reasoning": {
    "name": "twice-reasoning-94bfa66d7274",
    "file": "twice-reasoning-94bfa66d7274.zip",
    "sha256": "94bfa66d72748a3d01ea618b6b4f5b017f54add5e43cda57b721e9d8f9108508",
    "bytes": 4240542,
    "dataset": "158409714a4ef18814ce2cf24b6c579e4f489adbd9514f915e8e725354522a96",
    "labels": "smalltalk-labels.json",
    "axes": "smalltalk-axes.json"
  },
  "commonsense": {
    "file": "commonsense.json.gz",
    "sha256": "d8e69ea03d674131d9e4b7a45b41b2f47467c3adf6cbfdb5cfb4959639c64026",
    "bytes": 417839
  },
  "sizes": {
    "cutter-r3.json": 129806,
    "profile-terms-rvss.json": 119033,
    "profile-links-interview.json": 4069,
    "nlu/chunker-i8.sc.gz": 9108662,
    "twice-smallTalk-ae3ef9dbfd82.zip": 4204025,
    "twice-reasoning-94bfa66d7274.zip": 4240542,
    "commonsense.json.gz": 417839
  }
}
