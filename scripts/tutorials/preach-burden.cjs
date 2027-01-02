// The two steps of "How Preach works" that show what a message costs (its steps 18 and 19, "Now the Message
// Builder" and "Add your scripture"), recorded again on 2027-01-02 after every credit number became ten times larger.
// reprice.py lays them over those seconds of the finished videos; the sound is not touched.
const HP = require('./how-preach.cjs');
const from = HP.steps.findIndex((s) => /^Now the Message Builder/.test(s.say || ''));
module.exports = { ...HP, name: 'preach-burden', path: '/__slide/learns', steps: HP.steps.slice(from, from + 2), from };
