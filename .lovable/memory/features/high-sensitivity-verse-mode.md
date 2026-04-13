---
name: High-Sensitivity Verse Mode
description: Hidden reasoning mode that activates for doctrinally central, lexically sensitive, or commonly misinterpreted passages — applies stricter review and deeper reasoning
type: feature
---

## Purpose
Automatically detects verses with major doctrinal/theological weight and switches into stricter reasoning mode with enhanced contextual rigor, doctrinal precision, and resistance to inherited theological drift.

## Trigger Categories
- **Christology**: John 1:1, 1:14, 1:18, 8:58, 10:30, 14:7-11, 20:28; Isaiah 9:6, 44:6, 45:5; Col 1:15-19, 2:9; 1 Tim 3:16; Heb 1:1-3; Phil 2:5-11; Rev 1:8,17-18
- **New Birth / Spirit**: John 3:3-8; Acts 2:1-4,38-39; Acts 8,10,19; Mark 16:17-18; Rom 6:3-4; Titus 3:5
- **Oneness / Name**: Deut 6:4; Zech 14:9; Matt 28:19; Acts 4:12; Col 3:17; Eph 4:4-6; 1 Cor 8:6
- **Formation / Divine Nature**: 2 Pet 1:1-10; Gal 5:22-23; Rom 8:28-30; Heb 12:1-2; Gal 4:19; Col 1:27

## What It Does
- Injects HIGH_SENSITIVITY_PROMPT before the system prompt
- Forces MODEL_STUDY (pro model) instead of flash for sensitive verses
- Returns `highSensitivity: true` and `sensitivityCategory` in API response
- Applies to: study, deepen, question, verse-insight, word-insight actions

## UI Indicator
- Subtle "Deep Insight" badge with Shield icon appears in SmartInsightsPanel header when active

## Mandatory Reasoning Order (when active)
1. What does the text actually say?
2. What does the immediate context require?
3. What do key words mean lexically?
4. Which meaning is primary in this context?
5. What assumptions must be rejected (imported from outside)?
6. What doctrinal implications emerge from the text itself?
7. What broader scriptural witness confirms this reading?
8. What is the revelatory center?
