export default {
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
    "models/profiling/weights/semantics.json": "da789f90bab48b55669187bbc0ceec667b8bc9ec5b55a3fced280cbcd20dd43f",
    "wireVMTools/profiling/discovery/policy.json": "63fb0101855f07f4043227454eddd7be0272b39dac4098549ff3d9031c75093f",
    "models/toolVSS/weights/discovery.zip": "81d340e06674d329b021b0d25a0d80cebe4fc01806786dc0d7789b09b859f0b1",
    "models/wireVSS/weights/discovery.zip": "4b3f854cadc40c80f2bf2b234ed82bd6694d5a51898fafc99b4b789006f018c9",
    "wireVMTools/profiling/discovery/axes.json": "e6ffcbd45663f7d9f3b1f346d58cfc042380c24cd8d12734e3b0d07963aee74c",
    "wireVMTools/profiling/discovery/prompts.json": "4982b20e57af9315658650e9ec5fc50b225664299df3bbaac6ecbe930d05006b",
    "wireVMTools/profiling/discovery/links.json": "f0a73b16b27dc8ce51b49ada447bdb941df975f1cc78f6b3464f768fcf3f016e",
    "wireVMTools/profiling/discovery/reflections.json": "9114647d916e749856761b1f5879132460831e8c5cc3cbd08344e9dc4d53dda6",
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
  "build": "56532ffc285a545f",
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
      "label": "Profile",
      "text": "My name is Alex."
    },
    {
      "name": "profiling",
      "label": "Profile",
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
      "label": "Profile",
      "text": "I enjoy building prototypes with friends, but I need quiet time to think."
    },
    {
      "name": "knowledge",
      "label": "Knowledge",
      "text": "How many legs does a hen have?"
    }
  ],
  "apiProfile": "dc06b710492b9e4e38373b68c1b5d67e0bba66ea19bb00db5860699164a4bfbd",
  "apiCount": 94
}
