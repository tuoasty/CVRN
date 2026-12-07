import {Err, Ok, Result} from "@/shared/types/result";
import {MatchResultInput, MatchContext, MatchResultOutput} from "../types";
import {StandingMethod} from "@/shared/types/standing";
import {
    BONUS_CLOSE_WIN_POINTS,
    BONUS_FORFEIT_WIN_POINTS,
    BONUS_POINTS_PER_SET_LOST_MATCH,
    BONUS_SWEEP_WIN_POINTS,
    differentialBonus,
    FORFEIT_LVR,
    FORFEIT_POINTS_WITHOUT_BONUS,
    LVR_MAX_POINT_DIFF,
    LVR_MAX_SET_DIFF,
    LVR_POINT_WEIGHT,
    LVR_SCALE,
    LVR_SET_WEIGHT,
    POINTS_PER_SET,
    WIN_POINTS,
} from "@/shared/volleyball/matchScoring";

export function validateAndCalculateMatchResult(
    input: MatchResultInput,
    match: MatchContext,
    standingMethod: StandingMethod = "lvr"
): Result<MatchResultOutput> {
    let homeSetsWon = 0;
    let awaySetsWon = 0;
    let totalHomePoints = 0;
    let totalAwayPoints = 0;
    let homeTeamLvr: number | null = null;
    let awayTeamLvr: number | null = null;
    let homeTeamPoints: number | null = null;
    let awayTeamPoints: number | null = null;
    let homeTeamBonus: number | null = null;
    let awayTeamBonus: number | null = null;
    let pointDiff: number | null = null;
    let setsToInsert = input.sets;
    let matchMvpPlayerId: string | null = input.matchMvpPlayerId || null;
    let loserMvpPlayerId: string | null = input.loserMvpPlayerId || null;

    if (input.isForfeit) {
        if (!input.forfeitingTeam) {
            return Err({
                message: "Forfeiting team must be specified",
                code: "VALIDATION_ERROR"
            });
        }

        const minSets = match.best_of === 5 ? 3 : 2;

        if (input.forfeitingTeam === "both") {
            setsToInsert = Array.from({ length: minSets }, (_, i) => ({
                setNumber: i + 1,
                homeScore: 0,
                awayScore: 0,
            }));

            if (match.match_type === "season") {
                homeTeamLvr = FORFEIT_LVR.forfeiter;
                awayTeamLvr = FORFEIT_LVR.forfeiter;
                pointDiff = 0;
                homeTeamPoints = 0;
                awayTeamPoints = 0;
                homeTeamBonus = 0;
                awayTeamBonus = 0;
            }

            return Ok({
                homeSetsWon: 0,
                awaySetsWon: 0,
                homeTeamLvr,
                awayTeamLvr,
                homeTeamPoints,
                awayTeamPoints,
                homeTeamBonus,
                awayTeamBonus,
                pointDiff,
                setsToInsert,
                matchMvpPlayerId: null,
                loserMvpPlayerId: null,
            });
        }

        if (input.forfeitingTeam === "home") {
            awaySetsWon = minSets;
            homeSetsWon = 0;
        } else {
            homeSetsWon = minSets;
            awaySetsWon = 0;
        }

        setsToInsert = Array.from({ length: minSets }, (_, i) => ({
            setNumber: i + 1,
            homeScore: input.forfeitingTeam === "home" ? 0 : 25,
            awayScore: input.forfeitingTeam === "away" ? 0 : 25,
        }));

        if (match.match_type === "season") {
            if (input.forfeitingTeam === "home") {
                homeTeamLvr = FORFEIT_LVR.forfeiter;
                awayTeamLvr = FORFEIT_LVR.opponent;
            } else {
                homeTeamLvr = FORFEIT_LVR.opponent;
                awayTeamLvr = FORFEIT_LVR.forfeiter;
            }

            pointDiff = input.forfeitingTeam === "home" ? -25 * minSets : 25 * minSets;

            if (standingMethod === "points_without_bonus") {

                homeTeamPoints = input.forfeitingTeam === "home" ? 0 : FORFEIT_POINTS_WITHOUT_BONUS;
                awayTeamPoints = input.forfeitingTeam === "home" ? FORFEIT_POINTS_WITHOUT_BONUS : 0;
                homeTeamBonus = 0;
                awayTeamBonus = 0;
            } else {

                homeTeamPoints = input.forfeitingTeam === "home" ? 0 : BONUS_FORFEIT_WIN_POINTS;
                awayTeamPoints = input.forfeitingTeam === "home" ? BONUS_FORFEIT_WIN_POINTS : 0;
                homeTeamBonus = 0;
                awayTeamBonus = 0;
            }
        }

        matchMvpPlayerId = null;
        loserMvpPlayerId = null;
    } else {
        const expectedMinSets = match.best_of === 5 ? 3 : 2;
        const expectedMaxSets = match.best_of;

        if (input.sets.length < expectedMinSets || input.sets.length > expectedMaxSets) {
            return Err({
                message: `BO${match.best_of} must have ${expectedMinSets}-${expectedMaxSets} sets`,
                code: "VALIDATION_ERROR"
            });
        }

        for (const set of input.sets) {
            const minWinningScore = set.setNumber === 5 && match.best_of === 5 ? 15 : 25;
            const maxScore = Math.max(set.homeScore, set.awayScore);
            const minScore = Math.min(set.homeScore, set.awayScore);

            if (maxScore < minWinningScore) {
                return Err({
                    message: `Set ${set.setNumber}: Winning score must be at least ${minWinningScore}`,
                    code: "VALIDATION_ERROR"
                });
            }

            if (maxScore - minScore < 2) {
                return Err({
                    message: `Set ${set.setNumber}: Winner must win by at least 2 points`,
                    code: "VALIDATION_ERROR"
                });
            }

            if (maxScore < minWinningScore + 2 && minScore >= minWinningScore) {
                return Err({
                    message: `Set ${set.setNumber}: Invalid deuce score`,
                    code: "VALIDATION_ERROR"
                });
            }
        }

        input.sets.forEach(set => {
            if (set.homeScore > set.awayScore) {
                homeSetsWon++;
            } else {
                awaySetsWon++;
            }
            totalHomePoints += set.homeScore;
            totalAwayPoints += set.awayScore;
        });

        matchMvpPlayerId = input.matchMvpPlayerId || null;
        loserMvpPlayerId = input.loserMvpPlayerId || null;

        if (match.match_type === "season") {
            const setDiff = homeSetsWon - awaySetsWon;

            pointDiff = totalHomePoints - totalAwayPoints;

            const normalizedSetDiff = setDiff / LVR_MAX_SET_DIFF;
            const normalizedPointDiff = pointDiff / LVR_MAX_POINT_DIFF;

            const lvrValue = LVR_SCALE * (LVR_SET_WEIGHT * normalizedSetDiff + LVR_POINT_WEIGHT * normalizedPointDiff);

            homeTeamLvr = lvrValue;
            awayTeamLvr = -lvrValue;

            const homeWon = homeSetsWon > awaySetsWon;

            if (standingMethod === "points_without_bonus") {

                homeTeamPoints = homeWon ? WIN_POINTS - POINTS_PER_SET * awaySetsWon : POINTS_PER_SET * homeSetsWon;
                awayTeamPoints = homeWon ? POINTS_PER_SET * awaySetsWon : WIN_POINTS - POINTS_PER_SET * homeSetsWon;
                homeTeamBonus = 0;
                awayTeamBonus = 0;
            } else {
                const winnerPointDiff = homeWon ? pointDiff : -pointDiff;
                const bonus = differentialBonus(winnerPointDiff);

                const loserSets = homeWon ? awaySetsWon : homeSetsWon;
                const winnerPoints = loserSets === 0 ? BONUS_SWEEP_WIN_POINTS : BONUS_CLOSE_WIN_POINTS;
                const loserPoints = BONUS_POINTS_PER_SET_LOST_MATCH * loserSets;

                homeTeamPoints = homeWon ? winnerPoints : loserPoints;
                awayTeamPoints = homeWon ? loserPoints : winnerPoints;
                homeTeamBonus = homeWon ? bonus : 0;
                awayTeamBonus = homeWon ? 0 : bonus;
            }
        }
    }

    return Ok({
        homeSetsWon,
        awaySetsWon,
        homeTeamLvr,
        awayTeamLvr,
        homeTeamPoints,
        awayTeamPoints,
        homeTeamBonus,
        awayTeamBonus,
        pointDiff,
        setsToInsert,
        matchMvpPlayerId,
        loserMvpPlayerId,
    });
}
