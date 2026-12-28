export default {
  "joint": {
    "toolVSS": {
      "version": "starts162",
      "sha256": "bab9d03d9ab6b1360772a9318b685aa159adcde603eba039e1ef1a54251f4e9e",
      "bytes": 2397264,
      "positions": 4096,
      "partition": "boundary92",
      "parameterRules": {
        "name": true,
        "property": true,
        "arrow": true,
        "size": true,
        "lookup": true
      },
      "inputCondition": "input4",
      "referenceSearch": "place111"
    },
    "wireVSS": {
      "version": "starts162",
      "sha256": "596a89a0a11468824915410b1b29bd84b4a35633be88fd56728f1d6d024d9643",
      "bytes": 3677745,
      "positions": 4096,
      "partition": "boundary92",
      "parameterRules": {
        "name": true,
        "property": true,
        "arrow": true,
        "size": true,
        "lookup": true
      },
      "inputCondition": "input4",
      "referenceSearch": "place111"
    },
    "textVSA": {
      "version": "starts162",
      "sha256": "3d9a517b4914fa7f9c847fb0d4bad9e04a2581900137211217368663289f3cdb",
      "bytes": 10026378,
      "positions": 4096,
      "partition": "boundary92",
      "parameterRules": {
        "name": true,
        "property": true,
        "arrow": true,
        "size": true,
        "lookup": true
      },
      "inputCondition": "input4",
      "referenceSearch": "place111"
    },
    "toolLLM": {
      "version": "starts162",
      "sha256": "6c3f2c22b4ce7ab581298c80f77e377fa2ad454b02fd4c28170827084ce47e0f",
      "bytes": 291557792,
      "positions": 4096,
      "partition": "boundary92",
      "parameterRules": {
        "name": true,
        "property": true,
        "arrow": true,
        "size": true,
        "lookup": true
      },
      "inputCondition": "input4",
      "referenceSearch": "place111"
    }
  },
  "frameworks": {
    "work": {
      "basis": "Work habits · seven project dimensions",
      "note": "These are our own categories for how you describe a project, from leading and collaborating to mentoring, adapting and handling disagreement. They do not measure professional ability."
    },
    "personality": {
      "basis": "Big Five · five broad traits",
      "url": "https://ipip.ori.org/newBigFive5broadKey.htm",
      "note": "Social energy, cooperation, structure, composure and openness loosely correspond to extraversion, agreeableness, conscientiousness, emotional stability and openness. We use stories instead of administering the IPIP questionnaire."
    },
    "interests": {
      "basis": "Holland’s RIASEC · six interests and three leisure topics",
      "url": "https://www.onetcenter.org/IP.html",
      "note": "Hands-on, research, creative work, helping, persuasion and organization follow the six RIASEC themes. We added sport, nature and travel. Only the first six take part in the trained questionnaire model."
    },
    "venture": {
      "basis": "EntreComp · selected themes and our own examples",
      "url": "https://joint-research-centre.ec.europa.eu/scientific-activities/key-competences-lifelong-learning/entrecomp-entrepreneurship-competence-framework_en",
      "note": "We selected initiative, risk, experimentation, customer needs persistence and resourcefulness for the demo. This is a partial interpretation of entrepreneurship, not a full EntreComp assessment or a prediction of success."
    },
    "business": {
      "basis": "Business responsibilities · seven project categories",
      "note": "We distinguish sales, finance, people management, product, operations, marketing and customer support. This chart tracks reported responsibilities. It cannot establish years of experience."
    },
    "values": {
      "basis": "Schwartz’s values · selected priorities",
      "url": "https://doi.org/10.9707/2307-0919.1116",
      "note": "Autonomy, care, fairness, stability and achievement draw on self-direction, benevolence, universalism, security and achievement. We added contribution. These six preferences do not cover the complete theory."
    },
    "world": {
      "basis": "Outlook · six themes from everyday choices",
      "note": "These are our own prompts about influence, trust, expectations, changing your mind community and time horizon. They do not identify political or religious beliefs."
    },
    "culture": {
      "basis": "Cultural interests and learning · eight project categories",
      "note": "We look at reading, arts, science, history, learning, languages, documentaries and comparing evidence. Vocabulary and spelling do not measure intelligence or cultural worth."
    }
  },
  "profileAssets": {
    "build/kernels.wasm": "de118e0fa0ec18c899c9fa6c5756d50b605c8dad8bf0c86ecf745c41fb044c92",
    "models/profiling/weights/encoder.zip": "a59bf12a2ca8edd20ef9a94c2a18f3232862b88090fc021d79e63bf0b113d6b0",
    "models/profiling/weights/ratings.json": "4ba42241926390ab06e58d8164eaedac0a1ac5082c0a39a91eb6872e11131ad0",
    "models/profiling/weights/semantics.json": "489423eab2b9d41cbe6ddfc98676b2f6e3ac1de04a1585e8900c7d95a4a5d751",
    "models/profiling/weights/terms-rvss.json": "a9b72589c7185095e5c037ea0242481b9a2d81b8e3179833bab3493f3a6ed35d",
    "models/profiling/weights/terms-brainvss.json": "c924d833c878cbbf46683926f19b2d81c042fb8722aa13839b65f594430ddbd8",
    "wireVMTools/profiling/discovery/policy.json": "63fb0101855f07f4043227454eddd7be0272b39dac4098549ff3d9031c75093f",
    "models/toolVSS/weights/axes-rvss.zip": "4a7a9656aa903db07ea9f2892f3e10125f7ae6fbfcbcdf73182c81ce37d90f56",
    "models/toolVSS/weights/axes-brainvss.zip": "43e51738dc5c488587b1980c39f33f95ff25910f5a3476173a476b5ac7af0bb5",
    "models/toolVSS/weights/discovery.zip": "712dff14ea54483189fea7533f322cbf0220ff05ef91413003acb0500e4435f8",
    "models/wireVSS/weights/axes-rvss.zip": "2d8439d3c9289ffe5c9678dbc59529744188ff46c48f20eb8b32326361a5806d",
    "models/wireVSS/weights/axes-brainvss.zip": "bf9b2fdeca02165387d2cd14aae34818a6ff8fa8996691b85dc66ffc5152e2fd",
    "models/wireVSS/weights/discovery.zip": "af4cd3e881add7b622f9d28d3f43289da8a176780212f112b640857a1defd83b",
    "wireVMTools/profiling/discovery/axes.json": "20b6e5db9979a7e79392c73a5f4403fe538db723d04fe0fe1e582a22ade3ab93",
    "wireVMTools/profiling/discovery/prompts.json": "074af3b1c1a556d0be9daa788742affdb71d20e96dfd86e70ba5c60b437ffbd9",
    "wireVMTools/profiling/discovery/links.json": "f0a73b16b27dc8ce51b49ada447bdb941df975f1cc78f6b3464f768fcf3f016e",
    "wireVMTools/profiling/discovery/reflections.json": "6a7b47c4a1b19436532291bbd0c2d8ef2fd10a510dd4d8d613d6461fcf045cb6",
    "wireVMTools/profiling/discovery/frameworks.json": "5f11d6bf547e410319834357f98d475dca5841d97581283247b289f838076fe3"
  },
  "profileGroups": [
    {
      "id": "work",
      "name": "Work style",
      "summary": "How you turn an idea into a result",
      "axes": [
        {
          "id": "lead",
          "name": "Leadership",
          "low": "Individual craft",
          "score": null,
          "history": []
        },
        {
          "id": "team",
          "name": "Teamwork",
          "low": "Solo work",
          "score": null,
          "history": []
        },
        {
          "id": "craft",
          "name": "Depth",
          "low": "Breadth",
          "score": null,
          "history": []
        },
        {
          "id": "execute",
          "name": "Delivery",
          "low": "Exploration",
          "score": null,
          "history": []
        },
        {
          "id": "mentor",
          "name": "Mentoring",
          "low": "Own practice",
          "score": null,
          "history": []
        },
        {
          "id": "adaptive",
          "name": "Adaptability",
          "low": "Continuity",
          "score": null,
          "history": []
        },
        {
          "id": "mediate",
          "name": "Mediation",
          "low": "Direct debate",
          "score": null,
          "history": []
        }
      ]
    },
    {
      "id": "personality",
      "name": "Personality",
      "summary": "Patterns in how you relate, plan and explore",
      "axes": [
        {
          "id": "social",
          "name": "Social energy",
          "low": "Solitude",
          "score": null,
          "history": []
        },
        {
          "id": "warmth",
          "name": "Cooperation",
          "low": "Directness",
          "score": null,
          "history": []
        },
        {
          "id": "order",
          "name": "Structure",
          "low": "Spontaneity",
          "score": null,
          "history": []
        },
        {
          "id": "steady",
          "name": "Composure",
          "low": "Sensitivity",
          "score": null,
          "history": []
        },
        {
          "id": "open",
          "name": "Openness",
          "low": "Familiarity",
          "score": null,
          "history": []
        }
      ]
    },
    {
      "id": "interests",
      "name": "Interests",
      "summary": "Activities you choose when nobody sets the agenda",
      "axes": [
        {
          "id": "practical",
          "name": "Hands-on",
          "low": "Conceptual",
          "score": null,
          "history": []
        },
        {
          "id": "inquiry",
          "name": "Research",
          "low": "Application",
          "score": null,
          "history": []
        },
        {
          "id": "creative",
          "name": "Creative work",
          "low": "Established forms",
          "score": null,
          "history": []
        },
        {
          "id": "helping",
          "name": "Helping",
          "low": "Independent tasks",
          "score": null,
          "history": []
        },
        {
          "id": "enterprise",
          "name": "Persuasion",
          "low": "Behind the scenes",
          "score": null,
          "history": []
        },
        {
          "id": "systems",
          "name": "Organization",
          "low": "Flexibility",
          "score": null,
          "history": []
        },
        {
          "id": "movement",
          "name": "Sport & movement",
          "low": "Rest",
          "score": null,
          "history": []
        },
        {
          "id": "nature",
          "name": "Outdoors",
          "low": "Indoor pursuits",
          "score": null,
          "history": []
        },
        {
          "id": "travel",
          "name": "Travel",
          "low": "Local life",
          "score": null,
          "history": []
        }
      ]
    },
    {
      "id": "venture",
      "name": "Entrepreneurial style",
      "summary": "How you test an idea and handle uncertainty",
      "axes": [
        {
          "id": "initiative",
          "name": "Initiative",
          "low": "Taking a brief",
          "score": null,
          "history": []
        },
        {
          "id": "risk",
          "name": "Risk appetite",
          "low": "Security",
          "score": null,
          "history": []
        },
        {
          "id": "experiment",
          "name": "Testing ideas",
          "low": "Planning first",
          "score": null,
          "history": []
        },
        {
          "id": "opportunity",
          "name": "Customer focus",
          "low": "Personal vision",
          "score": null,
          "history": []
        },
        {
          "id": "persist",
          "name": "Persistence",
          "low": "Changing course",
          "score": null,
          "history": []
        },
        {
          "id": "resource",
          "name": "Resourcefulness",
          "low": "Securing resources",
          "score": null,
          "history": []
        }
      ]
    },
    {
      "id": "business",
      "name": "Business experience",
      "summary": "Responsibilities you have described taking on",
      "axes": [
        {
          "id": "sales",
          "name": "Sales",
          "low": "New to sales",
          "score": null,
          "history": []
        },
        {
          "id": "money",
          "name": "Finance",
          "low": "New to finance",
          "score": null,
          "history": []
        },
        {
          "id": "people",
          "name": "People",
          "low": "New to hiring",
          "score": null,
          "history": []
        },
        {
          "id": "product",
          "name": "Product",
          "low": "New to product",
          "score": null,
          "history": []
        },
        {
          "id": "operations",
          "name": "Operations",
          "low": "New to operations",
          "score": null,
          "history": []
        },
        {
          "id": "marketing",
          "name": "Marketing",
          "low": "New to marketing",
          "score": null,
          "history": []
        },
        {
          "id": "retention",
          "name": "Customer support",
          "low": "New to support",
          "score": null,
          "history": []
        }
      ]
    },
    {
      "id": "values",
      "name": "Values",
      "summary": "Priorities that surface when choices compete",
      "axes": [
        {
          "id": "autonomy",
          "name": "Autonomy",
          "low": "Belonging",
          "score": null,
          "history": []
        },
        {
          "id": "care",
          "name": "Care",
          "low": "Self-reliance",
          "score": null,
          "history": []
        },
        {
          "id": "fairness",
          "name": "Fairness",
          "low": "Merit",
          "score": null,
          "history": []
        },
        {
          "id": "security",
          "name": "Stability",
          "low": "Change",
          "score": null,
          "history": []
        },
        {
          "id": "achievement",
          "name": "Achievement",
          "low": "Contentment",
          "score": null,
          "history": []
        },
        {
          "id": "purpose",
          "name": "Contribution",
          "low": "Personal goals",
          "score": null,
          "history": []
        }
      ]
    },
    {
      "id": "world",
      "name": "Outlook",
      "summary": "How you describe change and other people",
      "axes": [
        {
          "id": "agency",
          "name": "Agency",
          "low": "Circumstance",
          "score": null,
          "history": []
        },
        {
          "id": "trust",
          "name": "Trust",
          "low": "Caution",
          "score": null,
          "history": []
        },
        {
          "id": "optimism",
          "name": "Optimism",
          "low": "Caution",
          "score": null,
          "history": []
        },
        {
          "id": "perspective",
          "name": "Perspectives",
          "low": "Conviction",
          "score": null,
          "history": []
        },
        {
          "id": "community",
          "name": "Community",
          "low": "Individual effort",
          "score": null,
          "history": []
        },
        {
          "id": "horizon",
          "name": "Long view",
          "low": "Near term",
          "score": null,
          "history": []
        }
      ]
    },
    {
      "id": "culture",
      "name": "Culture & ideas",
      "summary": "What you explore and how you learn",
      "axes": [
        {
          "id": "reading",
          "name": "Reading",
          "low": "Other media",
          "score": null,
          "history": []
        },
        {
          "id": "arts",
          "name": "The arts",
          "low": "Other pursuits",
          "score": null,
          "history": []
        },
        {
          "id": "science",
          "name": "Science",
          "low": "Everyday practice",
          "score": null,
          "history": []
        },
        {
          "id": "humanities",
          "name": "History & ideas",
          "low": "The present",
          "score": null,
          "history": []
        },
        {
          "id": "learning",
          "name": "Learning",
          "low": "Existing skills",
          "score": null,
          "history": []
        },
        {
          "id": "languages",
          "name": "Languages",
          "low": "One language",
          "score": null,
          "history": []
        },
        {
          "id": "media",
          "name": "Documentaries",
          "low": "Other formats",
          "score": null,
          "history": []
        },
        {
          "id": "reasoning",
          "name": "Comparing evidence",
          "low": "Intuition",
          "score": null,
          "history": []
        }
      ]
    }
  ],
  "build": "1b3edf8d277cbe63",
  "modules": [
    "diagram",
    "profiling",
    "knowledge"
  ],
  "examples": [
    {
      "name": "diagram",
      "label": "Diagram",
      "text": "Connect Client to API."
    },
    {
      "name": "diagram",
      "label": "Diagram",
      "text": "Move Cache below API."
    },
    {
      "name": "profiling",
      "label": "Stored facts",
      "text": "My name is Alex."
    },
    {
      "name": "profiling",
      "label": "Stored facts",
      "text": "What is my name?"
    },
    {
      "name": "knowledge",
      "label": "Knowledge",
      "text": "How many legs does a hen have?"
    }
  ],
  "emptyExamples": [
    {
      "name": "diagram",
      "label": "Diagram",
      "text": "Draw a diagram where Web sends requests to API. API connects to Search and Storage."
    },
    {
      "name": "diagram",
      "label": "Diagram",
      "text": "Draw a flow from Draft to Review to Publish."
    },
    {
      "name": "profiling",
      "label": "Stored facts",
      "text": "I enjoy building prototypes with friends, but I need quiet time to think."
    },
    {
      "name": "knowledge",
      "label": "Knowledge",
      "text": "How many legs does a hen have?"
    }
  ],
  "apiProfile": "71be90d3f912da6f36387db4a56d4d2aa3d759ea6c85701527b9ec7723de5fa9",
  "apiCount": 74
}
