import {
  isGround
} from "./chunk-S6W3QRNN.mjs";

// knowledge/lookup-strategies.mjs
function lookupGoalPattern({ goal }) {
  return [{ pattern: Object.fromEntries(Object.entries(goal).filter(([, value]) => isGround(value))) }];
}

export {
  lookupGoalPattern
};
