/** Same algorithm as client `phraseToUserId` / legacy forum login. */
export function phraseToUserId(phrase) {
    const joined = phrase.join('-');
    let hash = 0;
    for (let i = 0; i < joined.length; i++) {
        const char = joined.charCodeAt(i);
        hash = (hash << 5) - hash + char;
        hash = hash & hash;
    }
    return `user-${Math.abs(hash).toString(16)}`;
}
//# sourceMappingURL=phrase.js.map