// Preach editor + Pulpit Mode (tag: preach).
// These screens take their content from the opener, not from a table: /manuscript reads
// sessionStorage["manuscript_workspace_data"] and then refreshes from sermons by id (the base
// fixture's row "s0" — The Vine and the Branches — has no saved manuscript, so the stored
// sections are what open). So this file adds NO tables, rpc or functions (nothing here can
// collide with another screen's fixture); it only carries the example manuscript, which
// preach-shots.cjs places in sessionStorage / passes to the components as props.
const p = (...xs) => xs.map(x => `<p>${x}</p>`).join('');
const plain = html => html.replace(/<\/p><p>/g, '\n\n').replace(/<[^>]+>/g, '');
const sec = (id, label, icon, html, visible = true) => ({ id, label, icon, content: plain(html), contentHtml: html, visible });
const sections = [
  sec('scripture', 'Scripture', '📖', p('“Abide in me, and I in you. As the branch cannot bear fruit of itself, except it abide in the vine; no more can ye, except ye abide in me. I am the vine, ye are the branches: He that abideth in me, and I in him, the same bringeth forth much fruit: for without me ye can do nothing.”', 'John 15:4–5')),
  sec('opening', 'Opening', '🚪', p('Look at where Jesus is when He says this. It is the last night. The supper is over. Judas has already gone out into the dark… and the cross is hours away.', 'He does not use that night to teach them a method. He does not hand them a plan for the church. He takes eleven men who are about to be scattered, and He tells them one thing… stay.', 'Say it with me, church. <strong>Stay.</strong>')),
  sec('context', 'Context', '🏛', p('Every man at that table knew what a vine was. Israel was called the vine. The prophets said it. The psalmist sang it — “Thou hast brought a vine out of Egypt.”', 'So when Jesus says “I am the true vine,” He is not handing them a picture from the garden. He is telling them where the life has been all along. Not in the nation. Not in the building. In Him.')),
  sec('tension', 'Tension', '⚡', p('Now here is where it presses on us. We have learned to measure ourselves by fruit. How much did I do? How many did I reach? How busy was I for God this week?', 'And a branch can look busy. A branch can keep its leaves for days after it has been cut.', 'That is the danger in this room. Not that we stopped working… but that we kept working after we stopped abiding. Activity is not life. Leaves are not fruit.')),
  sec('revelation', 'Revelation', '💡', p('This is the law of the vine: <strong>connection comes before production.</strong> Every time.', 'The branch does not produce fruit. The branch bears it. The life is in the vine… the sap is in the vine… the fruit is the vine’s fruit, hanging on a branch that stayed.', 'That is why He says “without me ye can do nothing.” Not less. Not a little. Nothing.', 'You cannot strain your way into fruit. You can only stay your way into it.')),
  sec('application', 'Deep Application', '🎯', p('So the question tonight is not “what am I producing?” The question is “what am I connected to?”', 'Where did the prayer go? When did the Word become something you prepare from, and not something you live in?', 'Abiding has an address. It is a place you stay… and you know whether you have been staying there.')),
  sec('propheticBuild', 'Prophetic Build', '🔥', p('I hear the Lord saying to somebody… you are not barren. You are disconnected.', 'There is nothing wrong with the vine. The vine has never had a dry season. The life is still flowing… and it will flow into the first branch that comes back and stays.', 'Fruit is coming back to this house. Not because we are going to work harder… because we are going to abide deeper.')),
  sec('altarCall', 'Altar Call', '🙏', p('Nobody comes to the vine carrying grapes. You come as a branch. You come to be joined.', 'If you have been working without abiding… if the leaves are still on but the life is gone… this altar is where you get connected again.', 'Come. Don’t bring Him your fruit. Bring Him your branch.')),
  sec('extraNotes', 'Extra Notes', '📝', '', false),
];
const manuscript = { sermonId: 's0', title: 'The Vine and the Branches', anchorStatement: 'Connection comes before production.', sections };
module.exports = () => ({});
module.exports.manuscript = manuscript;
