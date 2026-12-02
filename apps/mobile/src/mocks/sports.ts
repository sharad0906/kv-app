import type { Schemas } from '@kv/api-client';
// Derived from spec/seed/sports.json; city counts from screens.html S02
export const sportsFixture: Schemas['Sport'][] = [
 {
  "code": "CRICKET",
  "name": "Cricket",
  "abbr": "CR",
  "color": "#0B1F3A",
  "sortOrder": 0,
  "enabled": true,
  "skills": [
   {
    "code": "BATTING_TECHNIQUE",
    "label": "Batting technique",
    "sortOrder": 0
   },
   {
    "code": "SHOT_RANGE",
    "label": "Shot range",
    "sortOrder": 1
   },
   {
    "code": "BOWLING_ACCURACY",
    "label": "Bowling accuracy",
    "sortOrder": 2
   },
   {
    "code": "BOWLING_VARIATION",
    "label": "Pace / spin variation",
    "sortOrder": 3
   },
   {
    "code": "FIELDING",
    "label": "Fielding",
    "sortOrder": 4
   },
   {
    "code": "WICKET_KEEPING",
    "label": "Wicket-keeping",
    "sortOrder": 5
   },
   {
    "code": "FITNESS",
    "label": "Fitness",
    "sortOrder": 6
   },
   {
    "code": "GAME_AWARENESS",
    "label": "Game awareness",
    "sortOrder": 7
   }
  ],
  "cityCoachCount": 920,
  "availableInCity": true
 },
 {
  "code": "FOOTBALL",
  "name": "Football",
  "abbr": "FB",
  "color": "#FF7A1A",
  "sortOrder": 1,
  "enabled": true,
  "skills": [
   {
    "code": "BALL_CONTROL",
    "label": "Ball control",
    "sortOrder": 0
   },
   {
    "code": "PASSING",
    "label": "Passing",
    "sortOrder": 1
   },
   {
    "code": "SHOOTING",
    "label": "Shooting",
    "sortOrder": 2
   },
   {
    "code": "DRIBBLING",
    "label": "Dribbling",
    "sortOrder": 3
   },
   {
    "code": "DEFENDING",
    "label": "Defending",
    "sortOrder": 4
   },
   {
    "code": "POSITIONING",
    "label": "Positioning",
    "sortOrder": 5
   },
   {
    "code": "FITNESS",
    "label": "Fitness",
    "sortOrder": 6
   },
   {
    "code": "GAME_IQ",
    "label": "Game IQ",
    "sortOrder": 7
   }
  ],
  "cityCoachCount": 541,
  "availableInCity": true
 },
 {
  "code": "BADMINTON",
  "name": "Badminton",
  "abbr": "BD",
  "color": "#16A34A",
  "sortOrder": 2,
  "enabled": true,
  "skills": [
   {
    "code": "FOOTWORK",
    "label": "Footwork",
    "sortOrder": 0
   },
   {
    "code": "CLEARS",
    "label": "Clears",
    "sortOrder": 1
   },
   {
    "code": "SMASH",
    "label": "Smash",
    "sortOrder": 2
   },
   {
    "code": "NET_PLAY",
    "label": "Drop & net play",
    "sortOrder": 3
   },
   {
    "code": "DEFENCE",
    "label": "Defence",
    "sortOrder": 4
   },
   {
    "code": "SERVE_RETURN",
    "label": "Serve & return",
    "sortOrder": 5
   },
   {
    "code": "FITNESS",
    "label": "Fitness",
    "sortOrder": 6
   },
   {
    "code": "GAME_IQ",
    "label": "Game IQ",
    "sortOrder": 7
   }
  ],
  "cityCoachCount": 486,
  "availableInCity": true
 },
 {
  "code": "VOLLEYBALL",
  "name": "Volleyball",
  "abbr": "VB",
  "color": "#1747D1",
  "sortOrder": 3,
  "enabled": true,
  "skills": [
   {
    "code": "SERVE",
    "label": "Serve",
    "sortOrder": 0
   },
   {
    "code": "RECEPTION",
    "label": "Reception",
    "sortOrder": 1
   },
   {
    "code": "SET",
    "label": "Set",
    "sortOrder": 2
   },
   {
    "code": "ATTACK",
    "label": "Attack",
    "sortOrder": 3
   },
   {
    "code": "BLOCK",
    "label": "Block",
    "sortOrder": 4
   },
   {
    "code": "DIG",
    "label": "Dig",
    "sortOrder": 5
   },
   {
    "code": "FITNESS",
    "label": "Fitness",
    "sortOrder": 6
   },
   {
    "code": "GAME_IQ",
    "label": "Game IQ",
    "sortOrder": 7
   }
  ],
  "cityCoachCount": 312,
  "availableInCity": true
 },
 {
  "code": "TENNIS",
  "name": "Tennis",
  "abbr": "TN",
  "color": "#7C3AED",
  "sortOrder": 4,
  "enabled": true,
  "skills": [
   {
    "code": "FOREHAND",
    "label": "Forehand",
    "sortOrder": 0
   },
   {
    "code": "BACKHAND",
    "label": "Backhand",
    "sortOrder": 1
   },
   {
    "code": "SERVE",
    "label": "Serve",
    "sortOrder": 2
   },
   {
    "code": "RETURN",
    "label": "Return",
    "sortOrder": 3
   },
   {
    "code": "VOLLEY",
    "label": "Volley",
    "sortOrder": 4
   },
   {
    "code": "FOOTWORK",
    "label": "Footwork",
    "sortOrder": 5
   },
   {
    "code": "FITNESS",
    "label": "Fitness",
    "sortOrder": 6
   },
   {
    "code": "MATCH_PLAY",
    "label": "Match play",
    "sortOrder": 7
   }
  ],
  "cityCoachCount": 138,
  "availableInCity": true
 },
 {
  "code": "TABLE_TENNIS",
  "name": "Table tennis",
  "abbr": "TT",
  "color": "#DC2626",
  "sortOrder": 5,
  "enabled": true,
  "skills": [
   {
    "code": "FOREHAND",
    "label": "Forehand",
    "sortOrder": 0
   },
   {
    "code": "BACKHAND",
    "label": "Backhand",
    "sortOrder": 1
   },
   {
    "code": "SERVE",
    "label": "Serve",
    "sortOrder": 2
   },
   {
    "code": "RECEIVE",
    "label": "Receive",
    "sortOrder": 3
   },
   {
    "code": "FOOTWORK",
    "label": "Footwork",
    "sortOrder": 4
   },
   {
    "code": "SPIN_CONTROL",
    "label": "Spin control",
    "sortOrder": 5
   },
   {
    "code": "MATCH_PLAY",
    "label": "Match play",
    "sortOrder": 6
   }
  ],
  "cityCoachCount": 97,
  "availableInCity": true
 },
 {
  "code": "BASKETBALL",
  "name": "Basketball",
  "abbr": "BB",
  "color": "#EA580C",
  "sortOrder": 6,
  "enabled": true,
  "skills": [
   {
    "code": "SHOOTING",
    "label": "Shooting",
    "sortOrder": 0
   },
   {
    "code": "BALL_HANDLING",
    "label": "Ball handling",
    "sortOrder": 1
   },
   {
    "code": "PASSING",
    "label": "Passing",
    "sortOrder": 2
   },
   {
    "code": "REBOUNDING",
    "label": "Rebounding",
    "sortOrder": 3
   },
   {
    "code": "DEFENCE",
    "label": "Defence",
    "sortOrder": 4
   },
   {
    "code": "COURT_VISION",
    "label": "Court vision",
    "sortOrder": 5
   },
   {
    "code": "FITNESS",
    "label": "Fitness",
    "sortOrder": 6
   }
  ],
  "cityCoachCount": 84,
  "availableInCity": true
 },
 {
  "code": "PICKLEBALL",
  "name": "Pickleball",
  "abbr": "PB",
  "color": "#0891B2",
  "sortOrder": 7,
  "enabled": true,
  "skills": [
   {
    "code": "DINKS",
    "label": "Dinks",
    "sortOrder": 0
   },
   {
    "code": "THIRD_SHOT_DROP",
    "label": "Third-shot drop",
    "sortOrder": 1
   },
   {
    "code": "SERVE_RETURN",
    "label": "Serve & return",
    "sortOrder": 2
   },
   {
    "code": "VOLLEYS",
    "label": "Volleys",
    "sortOrder": 3
   },
   {
    "code": "POSITIONING",
    "label": "Court positioning",
    "sortOrder": 4
   },
   {
    "code": "MATCH_PLAY",
    "label": "Match play",
    "sortOrder": 5
   }
  ],
  "cityCoachCount": 61,
  "availableInCity": true
 },
 {
  "code": "SWIMMING",
  "name": "Swimming",
  "abbr": "SW",
  "color": "#0EA5E9",
  "sortOrder": 8,
  "enabled": true,
  "skills": [
   {
    "code": "FREESTYLE",
    "label": "Freestyle",
    "sortOrder": 0
   },
   {
    "code": "BACKSTROKE",
    "label": "Backstroke",
    "sortOrder": 1
   },
   {
    "code": "BREASTSTROKE",
    "label": "Breaststroke",
    "sortOrder": 2
   },
   {
    "code": "BUTTERFLY",
    "label": "Butterfly",
    "sortOrder": 3
   },
   {
    "code": "STARTS_TURNS",
    "label": "Starts & turns",
    "sortOrder": 4
   },
   {
    "code": "ENDURANCE",
    "label": "Endurance",
    "sortOrder": 5
   }
  ],
  "cityCoachCount": 203,
  "availableInCity": true
 },
 {
  "code": "ATHLETICS",
  "name": "Athletics",
  "abbr": "AT",
  "color": "#65A30D",
  "sortOrder": 9,
  "enabled": true,
  "skills": [
   {
    "code": "SPEED",
    "label": "Speed",
    "sortOrder": 0
   },
   {
    "code": "ENDURANCE",
    "label": "Endurance",
    "sortOrder": 1
   },
   {
    "code": "EVENT_TECHNIQUE",
    "label": "Event technique",
    "sortOrder": 2
   },
   {
    "code": "STRENGTH",
    "label": "Strength",
    "sortOrder": 3
   },
   {
    "code": "FLEXIBILITY",
    "label": "Flexibility",
    "sortOrder": 4
   },
   {
    "code": "RACE_STRATEGY",
    "label": "Race strategy",
    "sortOrder": 5
   }
  ],
  "cityCoachCount": 176,
  "availableInCity": true
 }
];
