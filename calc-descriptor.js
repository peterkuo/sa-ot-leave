'use strict';
// Auto-generated calculator-kit descriptor payload for classic script & CommonJS adapters.
(function (root) {
  const descriptor = Object.freeze({
  "schemaVersion": "1.0.0",
  "id": "sa-ot-leave",
  "revision": "2.0.0",
  "mode": "production",
  "templates": [
    "A",
    "C",
    "D"
  ],
  "LAW_META": {
    "region": "SA",
    "jurisdiction": "SA",
    "taxYear": "2025-2026",
    "effectiveFrom": "2025-02-19",
    "effectiveTo": "2026-12-31",
    "reviewDue": "2027-01-01",
    "authority": "Saudi Ministry of Human Resources and Social Development (HRSD)",
    "officialUrl": "https://www.hrsd.gov.sa/en/knowledge-centre/decisions-and-regulations/regulation-and-procedures/labor-law",
    "checkedAt": "2026-12-31",
    "timeZone": "Asia/Riyadh",
    "sources": [
      "Saudi Labor Law (Royal Decree No. M/51, amended by Royal Decree No. M/44) — Art. 98 Ramadan working hours, Art. 107 Overtime (100% actual hourly wage + 50% basic hourly wage), Art. 109 Annual Leave (21 days < 5 yrs / 30 days >= 5 yrs), Art. 111 Leave Encashment (actual monthly wage / 30)",
      "Qiwa / MHRSD Labor Education Portal — https://www.qiwa.sa/en"
    ],
    "exclusions": [
      "End-of-service benefit (EOSB) is intentionally excluded from this tool.",
      "Contractual terms exceeding statutory minimums are not modeled."
    ],
    "assumptions": [
      "Monthly wage denominator is 30 calendar days; daily hours are 8h (240h/mo standard) or 6h (180h/mo Ramadan, Art. 98).",
      "All amounts are computed in integer halalas (1 SAR = 100 halalas) with HALF_UP rounding; overtime premium is derived as otTotal - otBase for exact zero-drift conservation."
    ]
  },
  "ruleSets": [
    {
      "id": "sa-labor-2025-2026",
      "from": "2025-02-19",
      "toExclusive": "2027-01-01",
      "paramsRef": "sa2026"
    }
  ],
  "format": {
    "currency": "SAR",
    "moneyDigits": 2,
    "decimal": ".",
    "group": ",",
    "date": "YYYY-MM-DD",
    "rounding": "HALF_UP"
  },
  "inputs": [
    {
      "id": "basicSar",
      "type": "money",
      "min": "0",
      "max": "100000000",
      "default": "6000",
      "allowGrouping": true,
      "privacy": "private",
      "required": true
    },
    {
      "id": "allowancesSar",
      "type": "money",
      "min": "0",
      "max": "100000000",
      "default": "2000",
      "allowGrouping": true,
      "privacy": "private",
      "required": true
    },
    {
      "id": "dailyHours",
      "type": "enum",
      "options": [
        "8",
        "6"
      ],
      "default": "8",
      "privacy": "public",
      "required": true
    },
    {
      "id": "otHours",
      "type": "decimal",
      "scale": 2,
      "min": "0",
      "max": "100000",
      "default": "20",
      "allowGrouping": true,
      "privacy": "private",
      "required": true
    },
    {
      "id": "tenureTier",
      "type": "enum",
      "options": [
        "under5",
        "over5"
      ],
      "default": "under5",
      "privacy": "public",
      "required": true
    },
    {
      "id": "leaveDays",
      "type": "decimal",
      "scale": 2,
      "min": "0",
      "max": "36500",
      "default": "15",
      "allowGrouping": true,
      "privacy": "private",
      "required": true
    },
    {
      "id": "leaveStartDate",
      "type": "date",
      "default": "2026-01-01",
      "privacy": "private",
      "required": false
    },
    {
      "id": "leaveEndDate",
      "type": "date",
      "default": "2026-09-18",
      "privacy": "private",
      "required": false
    },
    {
      "id": "leaveTakenDays",
      "type": "decimal",
      "scale": 2,
      "min": "0",
      "max": "36500",
      "default": "0",
      "emptyValue": "0",
      "allowGrouping": true,
      "privacy": "private",
      "required": false
    }
  ],
  "params": {
    "sa2026": {
      "maxSarHalalas": "100000000",
      "maxOtHundredths": "100000",
      "maxLeaveHundredths": "36500",
      "daysPerMonth": "30",
      "standardDailyHours": "8",
      "ramadanDailyHours": "6",
      "leaveUnder5": "21",
      "leaveOver5": "30",
      "daysPerYear": "365",
      "fiveYearDays": "1825",
      "hundred": "100"
    }
  },
  "nodes": [
    {
      "id": "checkedBasic",
      "op": "round.clamp",
      "args": [
        "$in.basicSar"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxSarHalalas",
      "errorField": "basicSar"
    },
    {
      "id": "checkedAllowances",
      "op": "round.clamp",
      "args": [
        "$in.allowancesSar"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxSarHalalas",
      "errorField": "allowancesSar"
    },
    {
      "id": "fullHalalas",
      "op": "math.add",
      "args": [
        "$n.checkedBasic",
        "$n.checkedAllowances"
      ]
    },
    {
      "id": "isRamadan",
      "op": "logic.eq",
      "args": [
        "$in.dailyHours",
        {
          "literal": "6"
        }
      ]
    },
    {
      "id": "dailyHoursInt",
      "op": "logic.if",
      "args": [
        "$n.isRamadan",
        "$p.ramadanDailyHours",
        "$p.standardDailyHours"
      ]
    },
    {
      "id": "monthlyHours",
      "op": "math.mul",
      "args": [
        "$p.daysPerMonth",
        "$n.dailyHoursInt"
      ]
    },
    {
      "id": "monthlyHoursScaled",
      "op": "math.mul",
      "args": [
        "$n.monthlyHours",
        "$p.hundred"
      ]
    },
    {
      "id": "basicHalfDenom",
      "op": "math.mul",
      "args": [
        "$n.monthlyHours",
        {
          "int": "2"
        }
      ]
    },
    {
      "id": "otDenom",
      "op": "math.mul",
      "args": [
        "$n.monthlyHoursScaled",
        {
          "int": "2"
        }
      ]
    },
    {
      "id": "fullTimes2",
      "op": "math.mul",
      "args": [
        "$n.fullHalalas",
        {
          "int": "2"
        }
      ]
    },
    {
      "id": "otRateNum",
      "op": "math.add",
      "args": [
        "$n.fullTimes2",
        "$n.checkedBasic"
      ]
    },
    {
      "id": "checkedOtHundredths",
      "op": "round.clamp",
      "args": [
        "$in.otHours"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxOtHundredths",
      "errorField": "otHours"
    },
    {
      "id": "otTotalHalalas",
      "op": "math.mulDivRound",
      "args": [
        "$n.otRateNum",
        "$n.checkedOtHundredths",
        "$n.otDenom"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "otBasePartHalalas",
      "op": "math.mulDivRound",
      "args": [
        "$n.fullHalalas",
        "$n.checkedOtHundredths",
        "$n.monthlyHoursScaled"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "otPremiumPartHalalas",
      "op": "math.sub",
      "args": [
        "$n.otTotalHalalas",
        "$n.otBasePartHalalas"
      ]
    },
    {
      "id": "basicTimes3",
      "op": "math.mul",
      "args": [
        "$n.checkedBasic",
        {
          "int": "3"
        }
      ]
    },
    {
      "id": "otBasic150Halalas",
      "op": "math.mulDivRound",
      "args": [
        "$n.basicTimes3",
        "$n.checkedOtHundredths",
        "$n.otDenom"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "allowanceLiftHalalas",
      "op": "math.sub",
      "args": [
        "$n.otTotalHalalas",
        "$n.otBasic150Halalas"
      ]
    },
    {
      "id": "hourlyFullHalalas",
      "op": "math.divRound",
      "args": [
        "$n.fullHalalas",
        "$n.monthlyHours"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "hourlyBasicHalfHalalas",
      "op": "math.divRound",
      "args": [
        "$n.checkedBasic",
        "$n.basicHalfDenom"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "hourlyOtRateHalalas",
      "op": "math.divRound",
      "args": [
        "$n.otRateNum",
        "$n.basicHalfDenom"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "isOver5",
      "op": "logic.eq",
      "args": [
        "$in.tenureTier",
        {
          "literal": "over5"
        }
      ]
    },
    {
      "id": "annualEntitlement",
      "op": "logic.if",
      "args": [
        "$n.isOver5",
        "$p.leaveOver5",
        "$p.leaveUnder5"
      ]
    },
    {
      "id": "checkedLeaveHundredths",
      "op": "round.clamp",
      "args": [
        "$in.leaveDays"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxLeaveHundredths",
      "errorField": "leaveDays"
    },
    {
      "id": "dailyFullHalalas",
      "op": "math.divRound",
      "args": [
        "$n.fullHalalas",
        "$p.daysPerMonth"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "leaveDenom",
      "op": "math.mul",
      "args": [
        "$p.daysPerMonth",
        "$p.hundred"
      ]
    },
    {
      "id": "leavePayHalalas",
      "op": "math.mulDivRound",
      "args": [
        "$n.fullHalalas",
        "$n.checkedLeaveHundredths",
        "$n.leaveDenom"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "totalSettlementHalalas",
      "op": "math.add",
      "args": [
        "$n.otTotalHalalas",
        "$n.leavePayHalalas"
      ]
    },
    {
      "id": "accrualSpan",
      "op": "date.days",
      "args": [
        "$in.leaveStartDate",
        "$in.leaveEndDate"
      ],
      "includeStart": true,
      "includeEnd": true,
      "requirePositiveActive": false,
      "errorField": "leaveEndDate"
    },
    {
      "id": "accrualServiceDays",
      "op": "math.add",
      "args": [
        "$n.accrualSpan.calendarDays",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "accrualYearsHundredths",
      "op": "math.mulDivRound",
      "args": [
        "$n.accrualServiceDays",
        "$p.hundred",
        "$p.daysPerYear"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "accrualIsOver5",
      "op": "logic.gt",
      "args": [
        "$n.accrualServiceDays",
        "$p.fiveYearDays"
      ]
    },
    {
      "id": "accrualTenureTier",
      "op": "logic.if",
      "args": [
        "$n.accrualIsOver5",
        {
          "literal": "over5"
        },
        {
          "literal": "under5"
        }
      ]
    },
    {
      "id": "accrualFirstDays",
      "op": "math.min",
      "args": [
        "$n.accrualServiceDays",
        "$p.fiveYearDays"
      ]
    },
    {
      "id": "accrualExtraRaw",
      "op": "math.sub",
      "args": [
        "$n.accrualServiceDays",
        "$p.fiveYearDays"
      ]
    },
    {
      "id": "accrualExtraDays",
      "op": "math.max",
      "args": [
        "$n.accrualExtraRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "accrualFirstWeighted",
      "op": "math.mul",
      "args": [
        "$n.accrualFirstDays",
        "$p.leaveUnder5"
      ]
    },
    {
      "id": "accrualExtraWeighted",
      "op": "math.mul",
      "args": [
        "$n.accrualExtraDays",
        "$p.leaveOver5"
      ]
    },
    {
      "id": "accrualWeightedSum",
      "op": "math.add",
      "args": [
        "$n.accrualFirstWeighted",
        "$n.accrualExtraWeighted"
      ]
    },
    {
      "id": "accruedDaysHundredths",
      "op": "math.mulDivRound",
      "args": [
        "$n.accrualWeightedSum",
        "$p.hundred",
        "$p.daysPerYear"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "checkedTakenHundredths",
      "op": "round.clamp",
      "args": [
        "$in.leaveTakenDays"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxLeaveHundredths",
      "errorField": "leaveTakenDays"
    },
    {
      "id": "accrualNetRaw",
      "op": "math.sub",
      "args": [
        "$n.accruedDaysHundredths",
        "$n.checkedTakenHundredths"
      ]
    },
    {
      "id": "accrualNetFloored",
      "op": "math.max",
      "args": [
        "$n.accrualNetRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "accrualNetLeaveDaysHundredths",
      "op": "math.min",
      "args": [
        "$n.accrualNetFloored",
        "$p.maxLeaveHundredths"
      ]
    }
  ],
  "outputs": [
    {
      "id": "basicHalalas",
      "ref": "$n.checkedBasic",
      "type": "money"
    },
    {
      "id": "allowancesHalalas",
      "ref": "$n.checkedAllowances",
      "type": "money"
    },
    {
      "id": "fullHalalas",
      "ref": "$n.fullHalalas",
      "type": "money"
    },
    {
      "id": "dailyHours",
      "ref": "$n.dailyHoursInt",
      "type": "integer",
      "unit": "hours/day"
    },
    {
      "id": "monthlyHours",
      "ref": "$n.monthlyHours",
      "type": "integer",
      "unit": "hours/mo"
    },
    {
      "id": "hourlyFullHalalas",
      "ref": "$n.hourlyFullHalalas",
      "type": "money"
    },
    {
      "id": "hourlyBasicHalfHalalas",
      "ref": "$n.hourlyBasicHalfHalalas",
      "type": "money"
    },
    {
      "id": "hourlyOtRateHalalas",
      "ref": "$n.hourlyOtRateHalalas",
      "type": "money"
    },
    {
      "id": "otBasePartHalalas",
      "ref": "$n.otBasePartHalalas",
      "type": "money"
    },
    {
      "id": "otPremiumPartHalalas",
      "ref": "$n.otPremiumPartHalalas",
      "type": "money"
    },
    {
      "id": "otTotalHalalas",
      "ref": "$n.otTotalHalalas",
      "type": "money"
    },
    {
      "id": "otBasic150Halalas",
      "ref": "$n.otBasic150Halalas",
      "type": "money"
    },
    {
      "id": "allowanceLiftHalalas",
      "ref": "$n.allowanceLiftHalalas",
      "type": "money"
    },
    {
      "id": "annualEntitlement",
      "ref": "$n.annualEntitlement",
      "type": "integer",
      "unit": "days/yr"
    },
    {
      "id": "dailyFullHalalas",
      "ref": "$n.dailyFullHalalas",
      "type": "money"
    },
    {
      "id": "leavePayHalalas",
      "ref": "$n.leavePayHalalas",
      "type": "money"
    },
    {
      "id": "totalSettlementHalalas",
      "ref": "$n.totalSettlementHalalas",
      "type": "money"
    },
    {
      "id": "accrualServiceDays",
      "ref": "$n.accrualServiceDays",
      "type": "integer",
      "unit": "days",
      "required": false
    },
    {
      "id": "accrualYearsHundredths",
      "ref": "$n.accrualYearsHundredths",
      "type": "decimal",
      "scale": 2,
      "unit": "yrs",
      "required": false
    },
    {
      "id": "accrualTenureTier",
      "ref": "$n.accrualTenureTier",
      "type": "text",
      "required": false
    },
    {
      "id": "accruedDaysHundredths",
      "ref": "$n.accruedDaysHundredths",
      "type": "decimal",
      "scale": 2,
      "unit": "days",
      "required": false
    },
    {
      "id": "accrualNetLeaveDaysHundredths",
      "ref": "$n.accrualNetLeaveDaysHundredths",
      "type": "decimal",
      "scale": 2,
      "unit": "days",
      "required": false
    }
  ],
  "layout": {
    "blocks": [
      {
        "type": "header"
      },
      {
        "type": "kpi",
        "refs": [
          "totalSettlementHalalas",
          "otTotalHalalas",
          "leavePayHalalas"
        ]
      },
      {
        "type": "quickInputs"
      },
      {
        "type": "breakdown"
      },
      {
        "type": "actions"
      },
      {
        "type": "sources"
      }
    ],
    "mobileTabs": [
      "calc",
      "statement"
    ]
  },
  "privacy": {
    "storage": "optIn",
    "share": "none",
    "shareFields": [],
    "allowSensitiveShare": false
  },
  "oracles": {
    "manifest": "tools/oracles/index.json",
    "required": [
      "SA-SPEC-1-BASIC-EQ-ACTUAL-10H",
      "SA-SPEC-2-ALLOWANCE-SPLIT-10H",
      "SA-SPEC-3-TENURE-UNDER5-21D",
      "SA-SPEC-4-TENURE-OVER5-30D",
      "SA-SPEC-5-LEAVE-ENCASHMENT-15D",
      "SA-SAMPLE-6K-2K-20H-15D",
      "SA-RAMADAN-6H-180H-12H-30D",
      "SA-ACCRUAL-EXACT-1Y-DST",
      "SA-ACCRUAL-6Y-LEAP-SPLIT",
      "SA-HALF-UP-EXACT-TIE"
    ]
  },
  "acceptance": {
    "capabilities": [
      "amount",
      "boundary",
      "field"
    ],
    "print": true,
    "offline": true
  }
});
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = descriptor;
  } else {
    root.CalculatorDescriptor = descriptor;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
