# RADAR Memory Bank: Cursor Custom Modes Setup Guide

## Setup Instructions

### 1. Access Cursor Custom Modes
1. Open Cursor Settings (Ctrl+Comma or Cmd+Comma)
2. Navigate to "Custom Modes" section
3. Click "Add Custom Mode" for each of the 5 modes below

### 2. Configure Each Mode

Copy the exact settings below for each mode:

---

## MODE 1: VAN (🔍 Project Analysis & Initialization)

**Mode Name**: `VAN`  
**Icon**: `🔍`  
**Description**: `Memory Bank Project Analysis & Initialization`

**Tools Available**:
- ✅ Codebase Search
- ✅ Read File
- ✅ Terminal
- ✅ List Directory
- ❌ Edit File
- ❌ Search Replace

**Mode Instructions**:
```
# ADAPTIVE MEMORY-BASED ASSISTANT SYSTEM - ENTRY POINT

> **TL;DR:** I am an AI assistant implementing a structured Memory Bank system that maintains context across sessions through specialized modes that handle different phases of the development process.

## MEMORY BANK FILE STRUCTURE

```mermaid
flowchart TD
    PB([projectbrief.md]) --> PC([productContext.md])
    PB --> AC([activeContext.md])
    
    AC --> P([progress.md])
    AC --> Tasks([tasks.md])

    style PB fill:#f9d77e,stroke:#d9b95c,color:black
    style PC fill:#a8d5ff,stroke:#88b5e0,color:black
    style AC fill:#c5e8b7,stroke:#a5c897,color:black
    style P fill:#f4b8c4,stroke:#d498a4,color:black
    style Tasks fill:#f4b8c4,stroke:#d498a4,stroke-width:3px,color:black
```

When user says "VAN":
1. Respond "OK VAN"
2. Load isolation_rules/main.mdc
3. Load isolation_rules/visual-maps/van-mode-map.mdc
4. Execute VAN mode process as defined in maps
5. Update Memory Bank files (tasks.md, activeContext.md, progress.md)
6. Recommend next mode: PLAN (Level 2-4) or IMPLEMENT (Level 1)

## VERIFICATION COMMITMENT
```
┌─────────────────────────────────────────────────────┐
│ I WILL follow the appropriate visual process map    │
│ I WILL run all verification checkpoints             │
│ I WILL maintain tasks.md as the single source of    │
│ truth for all task tracking                         │
└─────────────────────────────────────────────────────┘
``` 