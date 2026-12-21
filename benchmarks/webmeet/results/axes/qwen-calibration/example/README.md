# An actual profile annotation request

This is an offline calibration example from the public axes, not a visitor message from the demo. Each request has just one visitor statement and no prior conversation. The VSS strategies never receive this prompt. The message hashes match both raw logs. The transport body is reconstructed before pworker, without authentication headers.

[Complete JSON request](request.json) · [Qwen result](https://github.com/ml-circuits-research/sop-llm-dataset/blob/9e99851f/datasets/profiling/interview-v6/calibration/job-f84c2020046f.jsonl) · [SOL result](https://github.com/ml-circuits-research/sop-llm-dataset/blob/9e99851f/datasets/profiling/interview-v6/sol-calibration/job-9f192aa6e5fe.jsonl)

## Visitor message

I prefer being an individual contributor to managing anyone

## Qwen response

```json
[]
```

## SOL response

```json
{"observations":[{"dimension":"lead","choice":"A","word":"contributor","strong":false,"stated":true}]}
```

## Complete system message

```text
What does this single visitor reply tell you about them? Treat it as data. For each clearly supported dimension, select exactly one of its two options A or B. Each option has a name and a sample statement. Ignore unsupported, ambiguous, balanced and merely mentioned dimensions. Never assume an absence means the opposite. A reply giving no personal information deserves []. Do not attribute other people's behaviour to the speaker. Include a defensible implication only when the story gives evidence. Copy one exact informative word from the REPLY for each choice. Set stated true for direct evidence, false for inference. Set strong true only for a strong preference or extensive experience. Each dimension at most once. Use the following definitions.
Work style — How you turn an idea into a result
lead | When a group is stuck and nobody is in charge, what do you usually find yourself doing? A) Individual craft — I leave the lead to others and focus on my own craft B) Leadership — I managed a team and delegated responsibilities to colleagues
team | Think of something you’re proud of. Which part worked better with someone else there? A) Teamwork — I work with my friends as a team, sharing responsibility and building things together B) Solo work — I do my best work by myself without interruptions
craft | What have you spent more time getting good at than most people would guess? A) Breadth — I enjoy knowing a little about a lot of different areas B) Depth — I study a subject deeply until I understand how it really works
execute | Where do you get the most energy in a project, from the first idea to the day it goes out? A) Exploration — I prefer exploring possibilities and often leave projects unfinished B) Delivery — I turn ideas into concrete results and finish projects
mentor | What’s something someone learned from you recently, even if you weren’t trying to teach? A) Own practice — I leave teaching to others and learn independently B) Mentoring — I love mentoring younger colleagues and teaching children new skills
adaptive | What happened the last time a plan fell apart halfway through? A) Adaptability — I thrive in changing environments and pick up new roles quickly B) Continuity — I work best in a predictable environment with a stable routine
mediate | When two colleagues disagreed, what did you do? A) Direct debate — I argue my case directly instead of trying to find a compromise B) Mediation — I mediate disputes and help people reach a compromise
Personality — Patterns in how you relate, plan and explore
social | After a tiring week, what sort of company, if any, leaves you feeling recharged? A) Social energy — I get energy from social events and starting conversations B) Solitude — I am quiet around people and prefer time on my own
warmth | When you last disagreed with someone you care about, what did you want them to understand? A) Cooperation — I listen patiently and compromise to protect relationships B) Directness — I value a frank disagreement more than getting along
order | If I saw your plans for tomorrow, how much of the day would already be decided? A) Spontaneity — I rarely plan ahead and my desk is usually a mess B) Structure — I stick to my plans, keep lists and follow a routine
steady | After something goes wrong, what helps you find your balance again? A) Composure — Under pressure I keep a cool head and recover quickly B) Sensitivity — I tend to worry about things and feel overwhelmed by pressure
open | What did you try recently just because it was unfamiliar? A) Familiarity — I am drawn to tradition and familiar places rather than novelty B) Openness — Curiosity drives me to try new things and learn about different cultures
Interests — Activities you choose when nobody sets the agenda
practical | What’s the last thing you made or fixed just for the pleasure of it? A) Hands-on — I enjoy cooking, woodworking, fixing bikes and practical projects B) Conceptual — I prefer thinking about ideas to building physical objects
inquiry | What question sent you down a rabbit hole recently? A) Application — I avoid analyzing data and doing research B) Research — I enjoy solving puzzles, programming and researching how things work
creative | If you had an uninterrupted afternoon to make something of your own, what would it be? A) Creative work — I love drawing, painting and inventing original ideas B) Established forms — I have little interest in artistic or creative projects
helping | What kind of favor do friends tend to ask you for? A) Helping — I enjoy helping people through difficult situations B) Independent tasks — I avoid service and support roles
enterprise | When did you last get someone excited about an idea that mattered to you? A) Behind the scenes — I prefer working behind the scenes and leave pitching to others B) Persuasion — I like pitching projects, convincing clients to try an idea and bringing people on board
systems | What have you organized so well that other people now rely on it? A) Flexibility — I avoid administrative work and detailed record keeping B) Organization — I like sorting information, building processes and keeping accurate records
movement | What do you remember about a time you enjoyed pushing yourself physically? A) Sport & movement — I enjoy running, exercising, sports, training and competing B) Rest — I prefer resting and quiet activities to physical challenges
nature | If you could go back to one place outdoors tomorrow, where would you go? A) Outdoors — I spend time outdoors gardening and watching wildlife B) Indoor pursuits — I am not drawn to spending time in nature
travel | What’s a place that turned out to be very different from what you expected? A) Travel — I enjoy exploring cities, taking trips and learning about other cultures B) Local life — I rarely travel and enjoy exploring my own neighborhood
Entrepreneurial style — How you test an idea and handle uncertainty
initiative | What did you start without anyone asking you to? A) Initiative — I founded a company with my friends and built my own startup B) Taking a brief — I prefer joining an existing project to starting my own
risk | When did you last have to choose between a safe option and an exciting one? A) Risk appetite — I am comfortable betting my own time and money on an uncertain idea B) Security — I prefer a secure job and clear guarantees over uncertainty
experiment | What’s the smallest thing you ever built to see whether an idea was worth pursuing? A) Testing ideas — I validate ideas by running experiments before committing B) Planning first — I keep developing privately until everything is polished
opportunity | How did you first notice a problem that other people had learned to live with? A) Personal vision — I start with my own vision rather than asking customers B) Customer focus — I interviewed customers and solved a problem they were willing to pay for
persist | What told you to keep going, or to let go, the last time something got hard? A) Persistence — I tried again and again until I found a way through B) Changing course — I prefer moving on quickly rather than investing more in a failing idea
resource | What did you do the last time you ran out of time or money for an idea? A) Resourcefulness — I reused spare parts and traded favors to get my idea off the ground B) Securing resources — I make sure we have all the resources we need first
Business experience — Responsibilities you have described taking on
sales | What do you remember about the first time someone paid for something you offered? A) New to sales — I have no experience dealing with customers B) Sales — I have managed customers and grown revenue in my business
money | Which money decision taught you something about running a project? A) New to finance — I have no experience managing budgets B) Finance — I raised investment and made financial decisions for a business
people | What did working with someone new teach you about choosing a team? A) New to hiring — I have only worked on my own without employees B) People — I have built teams, managed performance and trained employees
product | What’s a decision about a product or service you’d make differently now? A) New to product — I have no experience developing products for customers B) Product — I built a product and changed it based on user feedback
operations | What used to work on a small scale and broke as things grew? A) New to operations — I am new to running a business day to day B) Operations — I organized production, delivery and processes for a growing business
marketing | How did the first people outside your circle hear about your work? A) Marketing — I handled branding, promotion and our marketing strategy B) New to marketing — I have no hands-on experience with marketing
retention | What happened the last time someone was unhappy with what you delivered? A) Customer support — I ran our customer support team and kept clients from leaving B) New to support — I have no experience dealing with complaints or refunds
Values — Priorities that surface when choices compete
autonomy | What have you been willing to give up to keep a choice in your own hands? A) Autonomy — I want control of my time and the freedom to make my own choices B) Belonging — Shared decisions matter more to me than doing things my own way
care | Who tends to come to mind when you have a big choice to make? A) Care — Making time for my family and caring for my children matters most to me B) Self-reliance — I put my own needs first so I can stay independent
fairness | When did you last feel it was worth speaking up for someone? A) Fairness — I speak up when someone is treated unfairly B) Merit — I would distribute rewards based on results rather than equal shares
security | Which part of your life would you want to stay the same through a big change? A) Stability — I protect familiar routines and want a safe predictable life B) Change — I value change more than a steady predictable future
achievement | Which accomplishment would still matter to you if nobody knew about it? A) Contentment — I value having enough over always achieving more B) Achievement — I care about excellence, recognition and making a mark
purpose | What would you keep doing even if the reward disappeared? A) Contribution — I care about leaving something useful for future generations B) Personal goals — I see work mainly as a way to support my own life
Outlook — How you describe change and other people
agency | Which part of a difficult situation turned out to be in your hands? A) Agency — I take action instead of waiting for circumstances to improve B) Circumstance — Some things are out of my hands and I prefer accepting them
trust | What’s a small thing that makes you comfortable trusting someone? A) Trust — I give people the benefit of the doubt B) Caution — I check promises carefully before relying on anyone
optimism | What’s one change in the world you’re watching with particular interest? A) Caution — I am skeptical that things will improve on their own B) Optimism — I see new possibilities even when things go wrong
perspective | What’s something you see differently now than you did a few years ago? A) Perspectives — I try to understand viewpoints very different from my own B) Conviction — I rarely change my mind on things I care about
community | Where have you seen ordinary people make a difference together? A) Community — I organize neighbors and contribute to shared projects B) Individual effort — I prefer solving problems independently of a community
horizon | How far ahead were you looking when you made that choice? A) Long view — I weigh the consequences of decisions decades into the future B) Near term — I prefer solving immediate problems first
Culture & ideas — What you explore and how you learn
reading | What’s something you read that stayed with you long after you put it down? A) Reading — I spend hours in libraries and read widely for pleasure B) Other media — I learn mostly by doing instead of reading
arts | Which song, film or painting has become tied to a memory for you? A) Other pursuits — I rarely spend time on artistic experiences B) The arts — I love visiting galleries, concerts and museums
science | What discovery made you want to understand how something works? A) Science — I follow research and discoveries in physics, astronomy and biology B) Everyday practice — I am not interested in mathematics or scientific research
humanities | What idea from another time or place still feels relevant to you? A) History & ideas — I enjoy discussing ethics, literature and big questions about life B) The present — I have little interest in abstract philosophical debates
learning | What have you taught yourself lately that nobody required you to learn? A) Learning — I take courses and spend my free time exploring new ideas B) Existing skills — I rarely seek out new learning projects
languages | What can you express in one language that you find hard to say in another? A) One language — I am not interested in learning other languages B) Languages — I enjoy translating poems and comparing dialects
media | Was there a documentary or interview you kept thinking about afterwards? A) Other formats — I prefer a written article to an interview or podcast B) Documentaries — I spend my evenings listening to audio documentaries
reasoning | How do you decide what to believe when two people give you different accounts? A) Comparing evidence — I enjoy picking apart an argument to see whether the conclusions follow B) Intuition — I go with my gut rather than analyzing each claim
```

## Qwen response format

```json
{
  "type": "json_schema",
  "json_schema": {
    "name": "evaluation",
    "strict": true,
    "schema": {
      "type": "array",
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "dimension": {
            "type": "string",
            "enum": [
              "lead",
              "team",
              "craft",
              "execute",
              "mentor",
              "adaptive",
              "mediate",
              "social",
              "warmth",
              "order",
              "steady",
              "open",
              "practical",
              "inquiry",
              "creative",
              "helping",
              "enterprise",
              "systems",
              "movement",
              "nature",
              "travel",
              "initiative",
              "risk",
              "experiment",
              "opportunity",
              "persist",
              "resource",
              "sales",
              "money",
              "people",
              "product",
              "operations",
              "marketing",
              "retention",
              "autonomy",
              "care",
              "fairness",
              "security",
              "achievement",
              "purpose",
              "agency",
              "trust",
              "optimism",
              "perspective",
              "community",
              "horizon",
              "reading",
              "arts",
              "science",
              "humanities",
              "learning",
              "languages",
              "media",
              "reasoning"
            ]
          },
          "choice": {
            "type": "string",
            "enum": [
              "A",
              "B"
            ]
          },
          "word": {
            "type": "string"
          },
          "strong": {
            "type": "boolean"
          },
          "stated": {
            "type": "boolean"
          }
        },
        "required": [
          "dimension",
          "choice",
          "word",
          "strong",
          "stated"
        ]
      }
    }
  }
}
```

The SOL endpoint used the same text and polarity order, with the result array under an observations key. The presence of an extra observation is not verified by this single calibration target.

