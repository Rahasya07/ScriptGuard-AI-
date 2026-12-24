import type {
  AnalysisHistoryItem,
  CharacterProfile,
  Contradiction,
  Episode,
  IntentionalElementNote,
  ObjectStateEntry,
  Scene,
  TimelineEvent,
  TrackedObject,
} from '../src/types/scriptguard.ts';

export const SAMPLE_SERIES_TITLE = 'The Glass Meridian';

const EP1_SCENES: Scene[] = [
  {
    id: 'EP01-S01',
    episodeId: 'sample-ep-1',
    episodeNumber: 1,
    episodeTitle: 'The Saltwater Dispatch',
    sceneNumber: 1,
    heading: 'EXT. PIER 9 HARBOR DOCK - NIGHT',
    location: 'Pier 9 Harbor Dock',
    timeOfDay: 'NIGHT',
    timelineMarker: 'Monday, Oct 12 · 23:40',
    isFlashback: false,
    characters: ['Nadia Okafor', 'Marcus Cole'],
    objects: ['Brass Meridian Watch', 'Harbor Dispatch Log'],
    summary:
      'Detective Nadia Okafor arrives as the ferry Kestrel burns at Pier 9. The harbor dispatch log timestamps the blaze at Monday, October 12, 23:40.',
    dialogues: [
      {
        character: 'Nadia Okafor',
        line: 'Harbor dispatch clocked the first explosion on Monday, October 12, at 23:40 sharp.',
      },
      {
        character: 'Marcus Cole',
        line: 'Nobody survives a diesel fire that fast. Unless they were already off the boat.',
      },
    ],
    rawText: `EXT. PIER 9 HARBOR DOCK - NIGHT
SUPER: MONDAY, OCTOBER 12 — 23:40.
Rain lashes the black water. The ferry Kestrel burns fifty yards off Pier 9.
NADIA OKAFOR pulls her Brass Meridian Watch from her trench coat, comparing it against the printed Harbor Dispatch Log.
NADIA OKAFOR: Harbor dispatch clocked the first explosion on Monday, October 12, at 23:40 sharp.
MARCUS COLE: Nobody survives a diesel fire that fast. Unless they were already off the boat.`,
    wordCount: 74,
    embeddingSource: 'local-hybrid',
  },
  {
    id: 'EP01-S02',
    episodeId: 'sample-ep-1',
    episodeNumber: 1,
    episodeTitle: 'The Saltwater Dispatch',
    sceneNumber: 2,
    heading: 'INT. MARITIME ARCHIVE - MORNING',
    location: 'Maritime Archive',
    timeOfDay: 'MORNING',
    timelineMarker: 'Tuesday, Oct 13 · 08:15',
    isFlashback: false,
    characters: ['Elena Vance', 'Julian Mercer'],
    objects: ['Harbor Keycard', 'Archive Blueprint'],
    summary:
      'Dr. Elena Vance meets shipping attorney Julian Mercer. Julian swears he has never been to Rotterdam.',
    dialogues: [
      {
        character: 'Elena Vance',
        line: 'The cargo manifesto routes through Rotterdam twice a quarter. You signed the customs waiver.',
      },
      {
        character: 'Julian Mercer',
        line: 'A clerk stamped my seal. I have never set foot in Rotterdam in my life.',
      },
    ],
    rawText: `INT. MARITIME ARCHIVE - MORNING
SUPER: TUESDAY, OCTOBER 13 — 08:15.
Fluorescent lights hum over steel map cabinets. ELENA VANCE slides a damp Archive Blueprint toward JULIAN MERCER.
ELENA VANCE: The cargo manifesto routes through Rotterdam twice a quarter. You signed the customs waiver.
JULIAN MERCER: A clerk stamped my seal. I have never set foot in Rotterdam in my life.
Elena clips her Harbor Keycard to her lanyard and locks the archive drawer.`,
    wordCount: 76,
    embeddingSource: 'local-hybrid',
  },
  {
    id: 'EP01-S03',
    episodeId: 'sample-ep-1',
    episodeNumber: 1,
    episodeTitle: 'The Saltwater Dispatch',
    sceneNumber: 3,
    heading: 'INT. ST. JUDE HOSPITAL LAB - FLASHBACK (2021)',
    location: 'St. Jude Hospital Lab',
    timeOfDay: 'DAY',
    timelineMarker: 'Flashback · Nov 2021',
    isFlashback: true,
    characters: ['Elena Vance', 'Clara Reyes'],
    objects: ['Cipher Ledger'],
    summary:
      'Explicit 2021 flashback showing Elena and Dr. Clara Reyes agreeing to seal the original Cipher Ledger in an off-site deposit box.',
    dialogues: [
      {
        character: 'Clara Reyes',
        line: 'If anyone traces this calibration data, they burn the entire wing down.',
      },
      {
        character: 'Elena Vance',
        line: 'Then we lock the Cipher Ledger away until we know who funded the trial.',
      },
    ],
    rawText: `INT. ST. JUDE HOSPITAL LAB - FLASHBACK (NOVEMBER 2021)
Three years earlier. Sunlight warms the glass lab walls.
CLARA REYES slides a leather-bound Cipher Ledger into a steel courier box beside ELENA VANCE.
CLARA REYES: If anyone traces this calibration data, they burn the entire wing down.
ELENA VANCE: Then we lock the Cipher Ledger away until we know who funded the trial.
END FLASHBACK.`,
    wordCount: 68,
    embeddingSource: 'local-hybrid',
  },
  {
    id: 'EP01-S04',
    episodeId: 'sample-ep-1',
    episodeNumber: 1,
    episodeTitle: 'The Saltwater Dispatch',
    sceneNumber: 4,
    heading: 'INT. POLICE BRIEFING ROOM - AFTERNOON',
    location: 'Police Briefing Room',
    timeOfDay: 'AFTERNOON',
    timelineMarker: 'Tuesday, Oct 13 · 14:20',
    isFlashback: false,
    characters: ['Nadia Okafor', 'Elena Vance', 'Marcus Cole'],
    objects: ['Harbor Keycard'],
    summary:
      'During initial questioning, Elena prematurely mentions "Sub-Level 4 Vault code 7714" before she discovers the ledger containing it in Episode 2.',
    dialogues: [
      {
        character: 'Nadia Okafor',
        line: 'We pulled a scorched keypad from the ferry hold. Any idea where it leads?',
      },
      {
        character: 'Elena Vance',
        line: 'Unless you have the Sub-Level 4 Vault code 7714, that keypad is useless.',
      },
    ],
    rawText: `INT. POLICE BRIEFING ROOM - AFTERNOON
SUPER: TUESDAY, OCTOBER 13 — 14:20.
Crime scene photographs cover the corkboard.
NADIA OKAFOR: We pulled a scorched keypad from the ferry hold. Any idea where it leads?
ELENA VANCE: Unless you have the Sub-Level 4 Vault code 7714, that keypad is useless.
Marcus exchanges a wary glance with Nadia. At this point in the investigation, nobody has recovered the Cipher Ledger.`,
    wordCount: 73,
    embeddingSource: 'local-hybrid',
  },
  {
    id: 'EP01-S05',
    episodeId: 'sample-ep-1',
    episodeNumber: 1,
    episodeTitle: 'The Saltwater Dispatch',
    sceneNumber: 5,
    heading: 'EXT. PIER 9 BREAKWATER - DUSK',
    location: 'Pier 9 Breakwater',
    timeOfDay: 'DUSK',
    timelineMarker: 'Tuesday, Oct 13 · 18:05',
    isFlashback: false,
    characters: ['Nadia Okafor', 'Liam Sato'],
    objects: ['Brass Meridian Watch', 'Silver Cufflink'],
    summary:
      'During a scuffle with a fleeing figure, Nadia drops the Brass Meridian Watch onto concrete rocks, shattering the crystal and snapping the mainspring.',
    dialogues: [
      {
        character: 'Liam Sato',
        line: 'Hold on, Detective—your watch took the fall.',
      },
      {
        character: 'Nadia Okafor',
        line: 'Shattered crystal. Dead stopped at 18:04. Keep bagging that silver cufflink instead.',
      },
    ],
    rawText: `EXT. PIER 9 BREAKWATER - DUSK
Wind whips across slick granite boulders. NADIA OKAFOR lunges for a fleeing silhouette and slips hard.
The Brass Meridian Watch flies from her pocket and smashes directly onto the concrete pier. Its glass crystal shatters completely and the hands freeze dead.
LIAM SATO: Hold on, Detective—your watch took the fall.
NADIA OKAFOR: Shattered crystal. Dead stopped at 18:04. Keep bagging that silver cufflink instead.`,
    wordCount: 74,
    embeddingSource: 'local-hybrid',
  },
  {
    id: 'EP01-S06',
    episodeId: 'sample-ep-1',
    episodeNumber: 1,
    episodeTitle: 'The Saltwater Dispatch',
    sceneNumber: 6,
    heading: 'INT. HARBOR DINER - NIGHT',
    location: 'Harbor Diner',
    timeOfDay: 'NIGHT',
    timelineMarker: 'Tuesday, Oct 13 · 21:30',
    isFlashback: false,
    characters: ['Marcus Cole', 'Elena Vance'],
    objects: ['Archive Blueprint'],
    summary:
      'Marcus warns Elena not to trust Julian Mercer; Elena defends Julian as loyal for now, setting up her later character shift.',
    dialogues: [
      {
        character: 'Marcus Cole',
        line: 'Mercer is shielding someone in port authority. Watch your back.',
      },
      {
        character: 'Elena Vance',
        line: 'He kept my research funded when the hospital pulled out. I trust him.',
      },
    ],
    rawText: `INT. HARBOR DINER - NIGHT
Neon diner light reflects off two untouched coffees.
MARCUS COLE: Mercer is shielding someone in port authority. Watch your back.
ELENA VANCE: He kept my research funded when the hospital pulled out. I trust him.
Marcus leaves the diner alone.`,
    wordCount: 44,
    embeddingSource: 'local-hybrid',
  },
];

const EP2_SCENES: Scene[] = [
  {
    id: 'EP02-S01',
    episodeId: 'sample-ep-2',
    episodeNumber: 2,
    episodeTitle: 'Cold Manifest',
    sceneNumber: 1,
    heading: 'INT. HARBOR DISPATCH OFFICE - MORNING',
    location: 'Harbor Dispatch Office',
    timeOfDay: 'MORNING',
    timelineMarker: 'Wednesday, Oct 14 · 09:00',
    isFlashback: false,
    characters: ['Marcus Cole', 'Liam Sato'],
    objects: ['Harbor Dispatch Log'],
    summary:
      'Marcus briefs Liam on the investigation but misstates that the ferry Kestrel burned down on Tuesday night, October 13.',
    dialogues: [
      {
        character: 'Marcus Cole',
        line: 'Check the dock cameras again—especially Tuesday night, October 13, when the ferry burned down.',
      },
      {
        character: 'Liam Sato',
        line: 'Pulling the full reel from Camera Four now.',
      },
    ],
    rawText: `INT. HARBOR DISPATCH OFFICE - MORNING
SUPER: WEDNESDAY, OCTOBER 14 — 09:00.
Stacks of wet folders clutter the desk. MARCUS COLE taps a red circle on the wall calendar.
MARCUS COLE: Check the dock cameras again—especially Tuesday night, October 13, when the ferry burned down.
LIAM SATO: Pulling the full reel from Camera Four now.`,
    wordCount: 57,
    embeddingSource: 'local-hybrid',
  },
  {
    id: 'EP02-S02',
    episodeId: 'sample-ep-2',
    episodeNumber: 2,
    episodeTitle: 'Cold Manifest',
    sceneNumber: 2,
    heading: 'INT. BANK DEPOSIT VAULT - LATE MORNING',
    location: 'Bank Deposit Vault',
    timeOfDay: 'DAY',
    timelineMarker: 'Wednesday, Oct 14 · 11:20',
    isFlashback: false,
    characters: ['Elena Vance', 'Nadia Okafor'],
    objects: ['Cipher Ledger'],
    summary:
      'Elena and Nadia open the sealed 2021 deposit box and Elena expresses shock discovering the Sub-Level 4 Vault code inside the Cipher Ledger for the first time.',
    dialogues: [
      {
        character: 'Elena Vance',
        line: 'Wait—there is a penciled code in the back margin I have never seen before. Sub-Level 4 Vault: 7714.',
      },
      {
        character: 'Nadia Okafor',
        line: 'So that is what opened the ferry keypad.',
      },
    ],
    rawText: `INT. BANK DEPOSIT VAULT - LATE MORNING
ELENA VANCE lifts the leather Cipher Ledger out of box 402 and breaks its intact 2021 wax seal.
She flips to the final page and gasps.
ELENA VANCE: Wait—there is a penciled code in the back margin I have never seen before. Sub-Level 4 Vault: 7714.
NADIA OKAFOR: So that is what opened the ferry keypad.`,
    wordCount: 65,
    embeddingSource: 'local-hybrid',
  },
  {
    id: 'EP02-S03',
    episodeId: 'sample-ep-2',
    episodeNumber: 2,
    episodeTitle: 'Cold Manifest',
    sceneNumber: 3,
    heading: 'EXT. NORTH QUAY - AFTERNOON',
    location: 'North Quay',
    timeOfDay: 'AFTERNOON',
    timelineMarker: 'Wednesday, Oct 14 · 15:00',
    isFlashback: false,
    characters: ['Nadia Okafor', 'Marcus Cole'],
    objects: ['Brass Meridian Watch'],
    summary:
      'Nadia calmly checks her Brass Meridian Watch—intact and ticking smoothly—to time the incoming tide.',
    dialogues: [
      {
        character: 'Nadia Okafor',
        line: 'Watch says three on the dot. Still keeps better time than the precinct clock.',
      },
    ],
    rawText: `EXT. NORTH QUAY - AFTERNOON
Fog rolls past the gantry cranes.
NADIA OKAFOR snaps open her pristine Brass Meridian Watch. The glass crystal gleams unbroken, the second hand sweeping cleanly in rhythm.
NADIA OKAFOR: Watch says three on the dot. Still keeps better time than the precinct clock.
Marcus checks his radio.`,
    wordCount: 53,
    embeddingSource: 'local-hybrid',
  },
  {
    id: 'EP02-S04',
    episodeId: 'sample-ep-2',
    episodeNumber: 2,
    episodeTitle: 'Cold Manifest',
    sceneNumber: 4,
    heading: 'INT. POLICE BRIEFING ROOM - EVENING',
    location: 'Police Briefing Room',
    timeOfDay: 'EVENING',
    timelineMarker: 'Wednesday, Oct 14 · 19:10',
    isFlashback: false,
    characters: ['Elena Vance', 'Nadia Okafor'],
    objects: ['Harbor Keycard', 'Cipher Ledger'],
    summary:
      'Elena explicitly leaves her Harbor Keycard locked inside the briefing room evidence tray with Nadia before going home.',
    dialogues: [
      {
        character: 'Elena Vance',
        line: 'I am leaving my Harbor Keycard right here on the briefing table tray. Do not let it leave this floor.',
      },
      {
        character: 'Nadia Okafor',
        line: 'Understood. It stays sealed under my log.',
      },
    ],
    rawText: `INT. POLICE BRIEFING ROOM - EVENING
ELENA VANCE unclips the blue Harbor Keycard from her jacket and sets it down inside the steel tray on the briefing table.
ELENA VANCE: I am leaving my Harbor Keycard right here on the briefing table tray. Do not let it leave this floor.
NADIA OKAFOR: Understood. It stays sealed under my log.
Elena exits alone into the elevator.`,
    wordCount: 65,
    embeddingSource: 'local-hybrid',
  },
  {
    id: 'EP02-S05',
    episodeId: 'sample-ep-2',
    episodeNumber: 2,
    episodeTitle: 'Cold Manifest',
    sceneNumber: 5,
    heading: 'INT. ST. JUDE HOSPITAL ATRIUM - NIGHT',
    location: 'St. Jude Hospital Atrium',
    timeOfDay: 'NIGHT',
    timelineMarker: 'Wednesday, Oct 14 · 21:00',
    isFlashback: false,
    characters: ['Clara Reyes', 'Nadia Okafor'],
    objects: ['Ferry Manifest'],
    summary:
      'Clara claims she never left St. Jude Hospital during the entire Monday night storm.',
    dialogues: [
      {
        character: 'Clara Reyes',
        line: 'Check the ward sheet. I stayed inside St. Jude all through Monday night’s storm.',
      },
    ],
    rawText: `INT. ST. JUDE HOSPITAL ATRIUM - NIGHT
CLARA REYES pulls her stethoscope tightly around her neck as Nadia approaches.
CLARA REYES: Check the ward sheet. I stayed inside St. Jude all through Monday night’s storm.
Nadia nods quietly without showing the printout folded in her pocket.`,
    wordCount: 44,
    embeddingSource: 'local-hybrid',
  },
  {
    id: 'EP02-S06',
    episodeId: 'sample-ep-2',
    episodeNumber: 2,
    episodeTitle: 'Cold Manifest',
    sceneNumber: 6,
    heading: 'INT. FERRY TERMINAL ARCHIVE - NIGHT',
    location: 'Ferry Terminal Archive',
    timeOfDay: 'NIGHT',
    timelineMarker: 'Wednesday, Oct 14 · 22:45',
    isFlashback: false,
    characters: ['Nadia Okafor', 'Liam Sato'],
    objects: ['Ferry Manifest', 'Ticket'],
    summary:
      'Liam finds the scanned boarding ticket proving Dr. Clara Reyes boarded Pier 9 at 22:55 on Monday, October 12.',
    dialogues: [
      {
        character: 'Liam Sato',
        line: 'Ticket stub 881-C. Dr. Clara Reyes swiped onto the Kestrel at Pier 9 on Monday night at 22:55.',
      },
    ],
    rawText: `INT. FERRY TERMINAL ARCHIVE - NIGHT
A dot-matrix printer clatters to life. LIAM SATO tears off the Ferry Manifest and points to row fourteen.
LIAM SATO: Ticket stub 881-C. Dr. Clara Reyes swiped onto the Kestrel at Pier 9 on Monday night at 22:55.
NADIA OKAFOR: Forty-five minutes before the fire.`,
    wordCount: 53,
    embeddingSource: 'local-hybrid',
  },
];

const EP3_SCENES: Scene[] = [
  {
    id: 'EP03-S01',
    episodeId: 'sample-ep-3',
    episodeNumber: 3,
    episodeTitle: 'Sub-Level Four',
    sceneNumber: 1,
    heading: 'EXT. BOATHOUSE ANNEX - DAWN',
    location: 'Boathouse Annex',
    timeOfDay: 'DAWN',
    timelineMarker: 'Thursday, Oct 15 · 05:30',
    isFlashback: false,
    characters: ['Liam Sato', 'Marcus Cole'],
    objects: ['Harbor Keycard'],
    summary:
      'Liam unlocks the restricted boathouse annex using Elena’s Harbor Keycard—with no explanation of how he retrieved it from the locked briefing room tray.',
    dialogues: [
      {
        character: 'Liam Sato',
        line: 'Good thing Elena’s Harbor Keycard still works on the side latch.',
      },
      {
        character: 'Marcus Cole',
        line: 'Stay low. We do not know who else is inside.',
      },
    ],
    rawText: `EXT. BOATHOUSE ANNEX - DAWN
SUPER: THURSDAY, OCTOBER 15 — 05:30.
Blue morning mist clings to the cedar siding. LIAM SATO pulls Elena’s blue Harbor Keycard from his coat pocket and swipes the magnetic reader. Green LED. Click.
LIAM SATO: Good thing Elena’s Harbor Keycard still works on the side latch.
MARCUS COLE: Stay low. We do not know who else is inside.`,
    wordCount: 68,
    embeddingSource: 'local-hybrid',
  },
  {
    id: 'EP03-S02',
    episodeId: 'sample-ep-3',
    episodeNumber: 3,
    episodeTitle: 'Sub-Level Four',
    sceneNumber: 2,
    heading: 'INT. BOATHOUSE ANNEX - DAWN',
    location: 'Boathouse Annex',
    timeOfDay: 'DAWN',
    timelineMarker: 'Thursday, Oct 15 · 05:45',
    isFlashback: false,
    characters: ['Marcus Cole', 'Liam Sato'],
    objects: ['Silver Cufflink', 'Usb'],
    summary:
      'They discover an engraved docking USB drive matching the initials on the Silver Cufflink from Episode 1.',
    dialogues: [
      {
        character: 'Marcus Cole',
        line: 'Same monogram as the silver cufflink you bagged at the breakwater.',
      },
    ],
    rawText: `INT. BOATHOUSE ANNEX - DAWN
Inside a dry locker sits a brass-tipped USB drive bearing the initials J.M.
MARCUS COLE: Same monogram as the silver cufflink you bagged at the breakwater.
LIAM SATO: Julian Mercer.`,
    wordCount: 34,
    embeddingSource: 'local-hybrid',
  },
  {
    id: 'EP03-S03',
    episodeId: 'sample-ep-3',
    episodeNumber: 3,
    episodeTitle: 'Sub-Level Four',
    sceneNumber: 3,
    heading: 'INT. WATERFRONT INTERROGATION SUITE - MORNING',
    location: 'Waterfront Interrogation Suite',
    timeOfDay: 'MORNING',
    timelineMarker: 'Thursday, Oct 15 · 10:15',
    isFlashback: false,
    characters: ['Julian Mercer', 'Elena Vance', 'Nadia Okafor'],
    objects: ['Cipher Ledger'],
    summary:
      'Julian casually reminisces about drinking at a Rotterdam dockhouse bar, contradicting his firm Episode 1 denial. Elena now confronts him openly, reflecting her earned shift in trust.',
    dialogues: [
      {
        character: 'Julian Mercer',
        line: 'You always got stubborn like this—remember that dockhouse bar we drank at in Rotterdam?',
      },
      {
        character: 'Elena Vance',
        line: 'I trusted you on Tuesday. After reading the Cipher Ledger, I know you financed the decoy shipment.',
      },
    ],
    rawText: `INT. WATERFRONT INTERROGATION SUITE - MORNING
Steel table. Cold rain on reinforced glass.
JULIAN MERCER leans back, smiling thinly at ELENA VANCE.
JULIAN MERCER: You always got stubborn like this—remember that dockhouse bar we drank at in Rotterdam?
ELENA VANCE: I trusted you on Tuesday. After reading the Cipher Ledger, I know you financed the decoy shipment.
Nadia slides the Rotterdam customs sheet across the table.`,
    wordCount: 70,
    embeddingSource: 'local-hybrid',
  },
  {
    id: 'EP03-S04',
    episodeId: 'sample-ep-3',
    episodeNumber: 3,
    episodeTitle: 'Sub-Level Four',
    sceneNumber: 4,
    heading: 'INT. SUB-LEVEL 4 VAULT CORRIDOR - AFTERNOON',
    location: 'Sub-Level 4 Vault Corridor',
    timeOfDay: 'AFTERNOON',
    timelineMarker: 'Thursday, Oct 15 · 13:30',
    isFlashback: false,
    characters: ['Nadia Okafor', 'Elena Vance', 'Marcus Cole'],
    objects: ['Cipher Ledger'],
    summary:
      'Using the code from the Cipher Ledger, the team opens the concrete Sub-Level 4 Vault beneath the port authority.',
    dialogues: [
      {
        character: 'Elena Vance',
        line: 'Code 7714. Now we see what was actually worth burning the Kestrel for.',
      },
    ],
    rawText: `INT. SUB-LEVEL 4 VAULT CORRIDOR - AFTERNOON
Elena punches 7-7-1-4 into the keypad beside the reinforced bulkhead. Heavy bolts retract with a hollow echo.
ELENA VANCE: Code 7714. Now we see what was actually worth burning the Kestrel for.
Inside stand rows of temperature-locked cold storage crates.`,
    wordCount: 51,
    embeddingSource: 'local-hybrid',
  },
  {
    id: 'EP03-S05',
    episodeId: 'sample-ep-3',
    episodeNumber: 3,
    episodeTitle: 'Sub-Level Four',
    sceneNumber: 5,
    heading: 'INT. SUB-LEVEL 4 VAULT - AFTERNOON',
    location: 'Sub-Level 4 Vault',
    timeOfDay: 'AFTERNOON',
    timelineMarker: 'Thursday, Oct 15 · 13:45',
    isFlashback: false,
    characters: ['Clara Reyes', 'Elena Vance', 'Nadia Okafor'],
    objects: ['Ferry Manifest', 'Vial'],
    summary:
      'Clara arrives with the police escort and confesses she boarded the ferry only to swap out compromised vials before the fire started.',
    dialogues: [
      {
        character: 'Clara Reyes',
        line: 'I lied about staying at St. Jude because I panicked. I got off the Kestrel at 23:20 with the damaged samples.',
      },
    ],
    rawText: `INT. SUB-LEVEL 4 VAULT - AFTERNOON
Clara Reyes steps forward between two officers, holding a stainless-steel vial case.
CLARA REYES: I lied about staying at St. Jude because I panicked. I got off the Kestrel at 23:20 with the damaged samples.
Elena lowers her eyes, taking in the confession.`,
    wordCount: 49,
    embeddingSource: 'local-hybrid',
  },
  {
    id: 'EP03-S06',
    episodeId: 'sample-ep-3',
    episodeNumber: 3,
    episodeTitle: 'Sub-Level Four',
    sceneNumber: 6,
    heading: 'EXT. PIER 9 OVERLOOK - NIGHT',
    location: 'Pier 9 Overlook',
    timeOfDay: 'NIGHT',
    timelineMarker: 'Thursday, Oct 15 · 20:00',
    isFlashback: false,
    characters: ['Nadia Okafor', 'Elena Vance', 'Marcus Cole'],
    objects: ['Cipher Ledger', 'Brass Meridian Watch'],
    summary:
      'Season act-break cliffhanger overlooking the salvaged ferry hull as a second unmarked shipping barge approaches.',
    dialogues: [
      {
        character: 'Marcus Cole',
        line: 'The manifest wasn’t missing a page. It was pointing to a second vessel.',
      },
      {
        character: 'Nadia Okafor',
        line: 'Then the real audit starts tonight.',
      },
    ],
    rawText: `EXT. PIER 9 OVERLOOK - NIGHT
Distant harbor lights flicker across calm water. Elena holds the sealed Cipher Ledger under her arm.
MARCUS COLE: The manifest wasn’t missing a page. It was pointing to a second vessel.
NADIA OKAFOR: Then the real audit starts tonight.
FADE OUT.`,
    wordCount: 46,
    embeddingSource: 'local-hybrid',
  },
];

export function createSampleEpisodes(): Episode[] {
  return [
    {
      id: 'sample-ep-1',
      episodeNumber: 1,
      title: 'The Saltwater Dispatch',
      fileName: 'the_glass_meridian_ep01.txt',
      format: 'SAMPLE',
      uploadedAt: '2026-10-12T18:00:00.000Z',
      status: 'indexed',
      sceneCount: EP1_SCENES.length,
      characterCount: 5,
      wordCount: EP1_SCENES.reduce((acc, s) => acc + s.wordCount, 0),
      synopsis:
        'A ferry burns at Pier 9. Detective Nadia Okafor opens an investigation linking a shattered brass watch, a customs waiver, and a locked subterranean vault.',
      scenes: EP1_SCENES,
      isSample: true,
    },
    {
      id: 'sample-ep-2',
      episodeNumber: 2,
      title: 'Cold Manifest',
      fileName: 'the_glass_meridian_ep02.txt',
      format: 'SAMPLE',
      uploadedAt: '2026-10-14T18:00:00.000Z',
      status: 'indexed',
      sceneCount: EP2_SCENES.length,
      characterCount: 4,
      wordCount: EP2_SCENES.reduce((acc, s) => acc + s.wordCount, 0),
      synopsis:
        'The sealed 2021 Cipher Ledger is recovered from a bank vault, while boarding manifests challenge Dr. Clara Reyes’s alibi during the Monday night storm.',
      scenes: EP2_SCENES,
      isSample: true,
    },
    {
      id: 'sample-ep-3',
      episodeNumber: 3,
      title: 'Sub-Level Four',
      fileName: 'the_glass_meridian_ep03.txt',
      format: 'SAMPLE',
      uploadedAt: '2026-10-15T18:00:00.000Z',
      status: 'indexed',
      sceneCount: EP3_SCENES.length,
      characterCount: 5,
      wordCount: EP3_SCENES.reduce((acc, s) => acc + s.wordCount, 0),
      synopsis:
        'Investigators breach the Boathouse Annex and confront Julian Mercer before unlocking the Sub-Level 4 Vault beneath the port authority.',
      scenes: EP3_SCENES,
      isSample: true,
    },
  ];
}

export function createSampleDemoContradictions(): Contradiction[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'SG-001',
      category: 'Knowledge',
      severity: 'Critical',
      title: 'Elena knows the Sub-Level 4 Vault code before discovering the ledger',
      episodeRefs: ['EP01', 'EP02'],
      sceneRefs: ['EP01-S04', 'EP02-S02'],
      relatedSceneIds: ['EP01-S04', 'EP02-S02'],
      charactersInvolved: ['Elena Vance', 'Nadia Okafor'],
      conflictingStatements: [
        'EP01-S04: Elena says "Unless you have the Sub-Level 4 Vault code 7714, that keypad is useless."',
        'EP02-S02: Elena breaks the intact 2021 wax seal on the Cipher Ledger and reacts to "a penciled code in the back margin I have never seen before. Sub-Level 4 Vault: 7714."',
      ],
      explanation:
        'Dr. Elena Vance states the exact vault code (7714) during the Episode 1 briefing, nearly 21 hours before she unseals the Cipher Ledger in Episode 2 and explicitly says she has never seen that code before.',
      supportingEvidence: [
        {
          episodeNumber: 1,
          sceneNumber: 4,
          sceneHeading: 'INT. POLICE BRIEFING ROOM - AFTERNOON',
          quote: 'Unless you have the Sub-Level 4 Vault code 7714, that keypad is useless.',
        },
        {
          episodeNumber: 2,
          sceneNumber: 2,
          sceneHeading: 'INT. BANK DEPOSIT VAULT - LATE MORNING',
          quote:
            'Wait—there is a penciled code in the back margin I have never seen before. Sub-Level 4 Vault: 7714.',
        },
      ],
      suggestedCorrection:
        'In EP01-S04, revise Elena’s line to refer only to the locked vault mechanism ("Without the Sub-Level 4 override code, that keypad is useless") and remove the digits 7714 until she discovers them in EP02-S02.',
      confidenceScore: 98,
      mode: 'demo',
      detectedAt: now,
    },
    {
      id: 'SG-002',
      category: 'Timeline',
      severity: 'High',
      title: 'Conflicting date for the ferry Kestrel fire',
      episodeRefs: ['EP01', 'EP02'],
      sceneRefs: ['EP01-S01', 'EP02-S01'],
      relatedSceneIds: ['EP01-S01', 'EP02-S01'],
      charactersInvolved: ['Marcus Cole', 'Nadia Okafor', 'Liam Sato'],
      conflictingStatements: [
        'EP01-S01: Harbor dispatch log records the explosion on Monday, October 12, at 23:40.',
        'EP02-S01: Marcus directs Liam to pull footage from "Tuesday night, October 13, when the ferry burned down."',
      ],
      explanation:
        'Both Episode 1’s official title card and Nadia’s reading of the Harbor Dispatch Log fix the ferry fire on Monday, Oct 12 at 23:40. In Episode 2, Marcus erroneously shifts the fire one full day later to Tuesday, Oct 13.',
      supportingEvidence: [
        {
          episodeNumber: 1,
          sceneNumber: 1,
          sceneHeading: 'EXT. PIER 9 HARBOR DOCK - NIGHT',
          quote: 'Harbor dispatch clocked the first explosion on Monday, October 12, at 23:40 sharp.',
        },
        {
          episodeNumber: 2,
          sceneNumber: 1,
          sceneHeading: 'INT. HARBOR DISPATCH OFFICE - MORNING',
          quote: 'Check the dock cameras again—especially Tuesday night, October 13, when the ferry burned down.',
        },
      ],
      suggestedCorrection:
        'Update Marcus Cole’s dialogue in EP02-S01 to "Monday night, October 12, when the ferry burned down" to stay aligned with the dispatch log and Clara’s boarding ticket.',
      confidenceScore: 95,
      mode: 'demo',
      detectedAt: now,
    },
    {
      id: 'SG-003',
      category: 'Object',
      severity: 'High',
      title: 'Shattered Brass Meridian Watch appears undamaged in Episode 2',
      episodeRefs: ['EP01', 'EP02'],
      sceneRefs: ['EP01-S05', 'EP02-S03'],
      relatedSceneIds: ['EP01-S05', 'EP02-S03'],
      charactersInvolved: ['Nadia Okafor', 'Liam Sato'],
      conflictingStatements: [
        'EP01-S05: The Brass Meridian Watch crystal shatters completely and freezes dead at 18:04.',
        'EP02-S03: Nadia snaps open the "pristine Brass Meridian Watch" with an unbroken crystal and sweeping second hand.',
      ],
      explanation:
        'No repair scene, replacement prop, or passage of time explains how Nadia’s heavily damaged watch returns to pristine working condition less than 21 hours later.',
      supportingEvidence: [
        {
          episodeNumber: 1,
          sceneNumber: 5,
          sceneHeading: 'EXT. PIER 9 BREAKWATER - DUSK',
          quote: 'Its glass crystal shatters completely and the hands freeze dead. "Shattered crystal. Dead stopped at 18:04."',
        },
        {
          episodeNumber: 2,
          sceneNumber: 3,
          sceneHeading: 'EXT. NORTH QUAY - AFTERNOON',
          quote: 'NADIA OKAFOR snaps open her pristine Brass Meridian Watch. The glass crystal gleams unbroken.',
        },
      ],
      suggestedCorrection:
        'Either add a short beat in EP02-S03 noting Nadia is checking her wristwatch or a jeweler’s temporary loaner, or keep the Meridian Watch cracked and frozen as a recurring visual motif.',
      confidenceScore: 96,
      mode: 'demo',
      detectedAt: now,
    },
    {
      id: 'SG-004',
      category: 'Dialogue',
      severity: 'Medium',
      title: 'Julian Mercer contradicts his denial of ever visiting Rotterdam',
      episodeRefs: ['EP01', 'EP03'],
      sceneRefs: ['EP01-S02', 'EP03-S03'],
      relatedSceneIds: ['EP01-S02', 'EP03-S03'],
      charactersInvolved: ['Julian Mercer', 'Elena Vance'],
      conflictingStatements: [
        'EP01-S02: Julian states "I have never set foot in Rotterdam in my life."',
        'EP03-S03: Julian reminisces "remember that dockhouse bar we drank at in Rotterdam?"',
      ],
      explanation:
        'Unless the writers intend to flag this as a deliberate slip-up exposing Julian’s lie (which Nadia does not call out in EP03-S03), the two lines directly contradict each other on his travel history.',
      supportingEvidence: [
        {
          episodeNumber: 1,
          sceneNumber: 2,
          sceneHeading: 'INT. MARITIME ARCHIVE - MORNING',
          quote: 'A clerk stamped my seal. I have never set foot in Rotterdam in my life.',
        },
        {
          episodeNumber: 3,
          sceneNumber: 3,
          sceneHeading: 'INT. WATERFRONT INTERROGATION SUITE - MORNING',
          quote: 'You always got stubborn like this—remember that dockhouse bar we drank at in Rotterdam?',
        },
      ],
      suggestedCorrection:
        'If intentional deceit, add a sharp reaction line from Nadia ("Funny—on Tuesday you told us you had never been there"). Otherwise adjust EP01-S02 so Julian claims he only visited Rotterdam briefly for unrelated counsel.',
      confidenceScore: 89,
      mode: 'demo',
      detectedAt: now,
    },
    {
      id: 'SG-005',
      category: 'Object',
      severity: 'Medium',
      title: 'Unexplained transfer of Harbor Keycard from briefing room to Liam',
      episodeRefs: ['EP02', 'EP03'],
      sceneRefs: ['EP02-S04', 'EP03-S01'],
      relatedSceneIds: ['EP02-S04', 'EP03-S01'],
      charactersInvolved: ['Elena Vance', 'Nadia Okafor', 'Liam Sato'],
      conflictingStatements: [
        'EP02-S04: Elena leaves the Harbor Keycard locked inside the briefing room evidence tray with Nadia ("Do not let it leave this floor").',
        'EP03-S01: Liam pulls Elena’s Harbor Keycard from his coat pocket to unlock the Boathouse Annex at dawn.',
      ],
      explanation:
        'The script emphasizes restricting the keycard to the briefing floor, yet Liam has possession of the exact card the next morning at an off-site dock with no handoff or authorization logged.',
      supportingEvidence: [
        {
          episodeNumber: 2,
          sceneNumber: 4,
          sceneHeading: 'INT. POLICE BRIEFING ROOM - EVENING',
          quote: 'I am leaving my Harbor Keycard right here on the briefing table tray. Do not let it leave this floor.',
        },
        {
          episodeNumber: 3,
          sceneNumber: 1,
          sceneHeading: 'EXT. BOATHOUSE ANNEX - DAWN',
          quote: 'LIAM SATO pulls Elena’s blue Harbor Keycard from his coat pocket and swipes the magnetic reader.',
        },
      ],
      suggestedCorrection:
        'Insert one line in EP03-S01 ("Nadia signed this out to me an hour ago") so the chain of custody remains airtight while preserving the dawn infiltration beat.',
      confidenceScore: 88,
      mode: 'demo',
      detectedAt: now,
    },
    {
      id: 'SG-006',
      category: 'Location',
      severity: 'Low',
      title: 'Clara Reyes alibi conflicts with Pier 9 ferry manifest',
      episodeRefs: ['EP02'],
      sceneRefs: ['EP02-S05', 'EP02-S06'],
      relatedSceneIds: ['EP02-S05', 'EP02-S06'],
      charactersInvolved: ['Clara Reyes', 'Nadia Okafor', 'Liam Sato'],
      conflictingStatements: [
        'EP02-S05: Clara asserts she stayed inside St. Jude Hospital all through Monday night’s storm.',
        'EP02-S06: Boarding ticket 881-C records Clara boarding the Kestrel at Pier 9 at 22:55 Monday night.',
      ],
      explanation:
        'Note: EP03-S05 resolves this as an intentional lie driven by panic. It is flagged Low severity here to remind script supervisors to track the confession beat against the earlier alibi.',
      supportingEvidence: [
        {
          episodeNumber: 2,
          sceneNumber: 5,
          sceneHeading: 'INT. ST. JUDE HOSPITAL ATRIUM - NIGHT',
          quote: 'Check the ward sheet. I stayed inside St. Jude all through Monday night’s storm.',
        },
        {
          episodeNumber: 2,
          sceneNumber: 6,
          sceneHeading: 'INT. FERRY TERMINAL ARCHIVE - NIGHT',
          quote: 'Ticket stub 881-C. Dr. Clara Reyes swiped onto the Kestrel at Pier 9 on Monday night at 22:55.',
        },
      ],
      suggestedCorrection:
        'No structural rewrite required if kept as intentional character deception; ensure St. Jude ward sheet discrepancy is briefly acknowledged in EP03-S05.',
      confidenceScore: 82,
      mode: 'demo',
      detectedAt: now,
    },
  ];
}

export function createSampleIntentionalNotes(): IntentionalElementNote[] {
  return [
    {
      type: 'Flashback',
      sceneRef: 'EP01-S03',
      description: 'St. Jude Hospital Lab scene dated November 2021 showing the Cipher Ledger being sealed.',
      whyNotError:
        'Explicitly marked as FLASHBACK (NOVEMBER 2021). It establishes how the ledger entered the bank vault rather than violating the October 2026 story timeline.',
    },
    {
      type: 'Character Development',
      sceneRef: 'EP01-S06 → EP03-S03',
      description: 'Elena Vance shifts from defending Julian Mercer to confronting him directly.',
      whyNotError:
        'Motivated by new evidence uncovered inside the Cipher Ledger in EP02-S02 and EP03-S02. This is earned arc progression, not a personality inconsistency.',
    },
    {
      type: 'Plot Twist',
      sceneRef: 'EP02-S05 → EP03-S05',
      description: 'Clara Reyes confesses her earlier hospital alibi was fabricated.',
      whyNotError:
        'The screenplay explicitly acknowledges her lie in EP03-S05 ("I lied about staying at St. Jude because I panicked"), closing the mystery deliberately.',
    },
  ];
}

export function createSampleHistory(contradictions: Contradiction[]): AnalysisHistoryItem[] {
  return [
    {
      id: 'hist-demo-init',
      timestamp: new Date(Date.now() - 1000 * 60 * 18).toISOString(),
      query: 'Audit all episodes for character knowledge, object continuity, dialogue, and timeline errors.',
      episodeScope: ['EP01', 'EP02', 'EP03'],
      retrievedSceneCount: 18,
      contradictionsFound: contradictions.length,
      consistencyScore: 68,
      mode: 'demo',
      modelName: 'Demonstration Snapshot',
      summary:
        'Demonstration audit across all 3 episodes of "The Glass Meridian" identified 6 continuity issues (1 Critical, 2 High, 2 Medium, 1 Low) while correctly clearing 3 intentional flashbacks, arc shifts, and confessions.',
      contradictions,
      intentionalNotes: createSampleIntentionalNotes(),
    },
  ];
}

export function buildCharacterProfiles(
  episodes: Episode[],
  contradictions: Contradiction[]
): CharacterProfile[] {
  const sampleMeta: Record<
    string,
    {
      role: string;
      description: string;
      relationships: Array<{ target: string; relation: string }>;
      developmentArc: string;
      knowledgeLog: CharacterProfile['knowledgeLog'];
    }
  > = {
    'Elena Vance': {
      role: 'Lead Researcher',
      description:
        'Senior biomedical scientist at St. Jude Hospital investigating unauthorized shipping of trial data.',
      relationships: [
        { target: 'Nadia Okafor', relation: 'Investigative ally' },
        { target: 'Clara Reyes', relation: 'Former lab partner' },
        { target: 'Julian Mercer', relation: 'Counsel turned suspect' },
      ],
      developmentArc:
        'Transitions from trusting Julian Mercer unconditionally (EP01) to confronting him with hard evidence from the Cipher Ledger (EP03).',
      knowledgeLog: [
        { fact: 'Agreed to seal Cipher Ledger (2021)', episodeNumber: 1, sceneNumber: 3, status: 'learned' },
        { fact: 'Quoted Sub-Level 4 Vault code 7714', episodeNumber: 1, sceneNumber: 4, status: 'referenced_early' },
        { fact: 'Discovered code 7714 inside Cipher Ledger', episodeNumber: 2, sceneNumber: 2, status: 'learned' },
      ],
    },
    'Nadia Okafor': {
      role: 'Lead Detective',
      description:
        'Port homicide investigator carrying her late father’s Brass Meridian Watch and leading the Kestrel arson case.',
      relationships: [
        { target: 'Marcus Cole', relation: 'Harbor liaison' },
        { target: 'Liam Sato', relation: 'Forensic partner' },
        { target: 'Elena Vance', relation: 'Key witness & collaborator' },
      ],
      developmentArc:
        'Steady procedural focus, shifting from reactive fire investigation to uncovering systemic smuggling beneath the port.',
      knowledgeLog: [
        { fact: 'Ferry Kestrel burned Oct 12 at 23:40', episodeNumber: 1, sceneNumber: 1, status: 'learned' },
        { fact: 'Clara boarded Pier 9 at 22:55', episodeNumber: 2, sceneNumber: 6, status: 'learned' },
      ],
    },
    'Marcus Cole': {
      role: 'Harbor Security Specialist',
      description:
        'Former maritime inspector wary of port authority cover-ups and Julian Mercer’s influence.',
      relationships: [
        { target: 'Nadia Okafor', relation: 'Trusted partner' },
        { target: 'Liam Sato', relation: 'Field collaborator' },
        { target: 'Julian Mercer', relation: 'Suspicious rival' },
      ],
      developmentArc:
        'Maintains healthy skepticism throughout, eventually linking the cufflink monogram to the boathouse USB drive.',
      knowledgeLog: [
        { fact: 'Cited ferry fire as Oct 13 (conflicts w/ EP01)', episodeNumber: 2, sceneNumber: 1, status: 'disputed' },
        { fact: 'Matched J.M. monogram on USB drive', episodeNumber: 3, sceneNumber: 2, status: 'learned' },
      ],
    },
    'Julian Mercer': {
      role: 'Shipping Counsel',
      description:
        'Polished maritime attorney who funded Elena’s research while routing cargo through Rotterdam.',
      relationships: [
        { target: 'Elena Vance', relation: 'Patron / Former confidant' },
        { target: 'Marcus Cole', relation: 'Adversary' },
      ],
      developmentArc:
        'Mask of composed innocence cracks during the Episode 3 interrogation when he slips up regarding Rotterdam.',
      knowledgeLog: [
        { fact: 'Claimed never visiting Rotterdam', episodeNumber: 1, sceneNumber: 2, status: 'disputed' },
        { fact: 'Referenced drinking at Rotterdam dockhouse bar', episodeNumber: 3, sceneNumber: 3, status: 'disputed' },
      ],
    },
    'Liam Sato': {
      role: 'Digital Forensics Officer',
      description:
        'Detail-oriented technician specializing in harbor CCTV reels, transit manifests, and physical evidence.',
      relationships: [
        { target: 'Nadia Okafor', relation: 'Direct supervisor' },
        { target: 'Marcus Cole', relation: 'Field partner' },
      ],
      developmentArc:
        'Moves from evidence recovery at the breakwater to field infiltration of the Boathouse Annex.',
      knowledgeLog: [
        { fact: 'Recovered ticket stub 881-C (Clara Reyes)', episodeNumber: 2, sceneNumber: 6, status: 'learned' },
        { fact: 'Possessed Elena’s Harbor Keycard without logged transfer', episodeNumber: 3, sceneNumber: 1, status: 'disputed' },
      ],
    },
    'Clara Reyes': {
      role: 'Clinical Director',
      description:
        'Co-author of the 2021 calibration study at St. Jude Hospital caught between panic and loyalty.',
      relationships: [
        { target: 'Elena Vance', relation: 'Former colleague' },
        { target: 'Nadia Okafor', relation: 'Investigator' },
      ],
      developmentArc:
        'Initial fear pushes her into fabricating an alibi before taking responsibility in the Sub-Level 4 Vault.',
      knowledgeLog: [
        { fact: 'Claimed staying at St. Jude during storm', episodeNumber: 2, sceneNumber: 5, status: 'disputed' },
        { fact: 'Confessed boarding Kestrel to swap damaged vials', episodeNumber: 3, sceneNumber: 5, status: 'learned' },
      ],
    },
  };

  const charStats = new Map<
    string,
    {
      episodeSet: Set<number>;
      sceneCount: number;
      dialogueCount: number;
      appearances: CharacterProfile['appearances'];
    }
  >();

  for (const ep of episodes) {
    for (const scene of ep.scenes) {
      for (const name of scene.characters) {
        if (!charStats.has(name)) {
          charStats.set(name, {
            episodeSet: new Set(),
            sceneCount: 0,
            dialogueCount: 0,
            appearances: [],
          });
        }
        const entry = charStats.get(name)!;
        entry.episodeSet.add(ep.episodeNumber);
        entry.sceneCount += 1;
        const dCount = scene.dialogues.filter((d) => d.character === name).length;
        entry.dialogueCount += dCount;
        entry.appearances.push({
          episodeNumber: ep.episodeNumber,
          sceneNumber: scene.sceneNumber,
          sceneHeading: scene.heading,
          dialogueCount: dCount,
          note: scene.summary,
        });
      }
    }
  }

  return Array.from(charStats.entries())
    .map(([name, stats]) => {
      const meta = sampleMeta[name];
      const relatedContradictions = contradictions
        .filter((c) => c.charactersInvolved.some((ci) => ci.toLowerCase() === name.toLowerCase()))
        .map((c) => c.id);

      return {
        name,
        role: meta?.role || 'Recurring Character',
        description:
          meta?.description ||
          `Appears across ${stats.episodeSet.size} episode${stats.episodeSet.size === 1 ? '' : 's'} with ${stats.dialogueCount} indexed dialogue lines.`,
        episodeNumbers: Array.from(stats.episodeSet).sort((a, b) => a - b),
        sceneCount: stats.sceneCount,
        dialogueCount: stats.dialogueCount,
        relationships: meta?.relationships || [],
        knowledgeLog: meta?.knowledgeLog || [],
        developmentArc:
          meta?.developmentArc ||
          'Automatically extracted from uploaded script appearances; run live AI analysis for arc evaluation.',
        contradictionIds: relatedContradictions,
        appearances: stats.appearances,
      };
    })
    .sort((a, b) => b.sceneCount - a.sceneCount);
}

export function buildTimelineEvents(
  episodes: Episode[],
  contradictions: Contradiction[]
): TimelineEvent[] {
  const flaggedSceneIds = new Set<string>();
  const conflictReasons = new Map<string, string>();

  for (const c of contradictions) {
    if (c.category === 'Timeline' || c.category === 'Location' || c.category === 'Knowledge') {
      for (const sid of c.relatedSceneIds) {
        flaggedSceneIds.add(sid);
        conflictReasons.set(sid, c.title);
      }
    }
  }

  const events: TimelineEvent[] = [];
  let order = 1;

  for (const ep of episodes) {
    for (const scene of ep.scenes) {
      const [datePart, timePart] = scene.timelineMarker.split('·').map((s) => s.trim());
      events.push({
        id: `tl-${scene.id}`,
        chronologicalOrder: scene.isFlashback ? 0 : order++,
        dateLabel: datePart || scene.timelineMarker,
        timeLabel: timePart || scene.timeOfDay,
        episodeNumber: ep.episodeNumber,
        sceneNumber: scene.sceneNumber,
        sceneHeading: scene.heading,
        event: scene.summary,
        characters: scene.characters,
        isFlashback: scene.isFlashback,
        hasConflict: flaggedSceneIds.has(scene.id),
        conflictReason: conflictReasons.get(scene.id),
      });
    }
  }

  return events.sort((a, b) => {
    if (a.isFlashback && !b.isFlashback) return -1;
    if (!a.isFlashback && b.isFlashback) return 1;
    if (a.episodeNumber !== b.episodeNumber) return a.episodeNumber - b.episodeNumber;
    return a.sceneNumber - b.sceneNumber;
  });
}

export function buildTrackedObjects(
  episodes: Episode[],
  contradictions: Contradiction[]
): TrackedObject[] {
  const sampleObjectDetails: Record<
    string,
    { category: string; entries: ObjectStateEntry[]; errorSummary?: string }
  > = {
    'Brass Meridian Watch': {
      category: 'Hero Prop',
      errorSummary: 'Shattered crystal and stopped hands in EP01-S05; pristine and ticking in EP02-S03 with no repair.',
      entries: [
        {
          episodeNumber: 1,
          sceneNumber: 1,
          location: 'Pier 9 Harbor Dock',
          owner: 'Nadia Okafor',
          condition: 'Working',
          note: 'Used to cross-check the harbor dispatch timestamp.',
          flagged: false,
        },
        {
          episodeNumber: 1,
          sceneNumber: 5,
          location: 'Pier 9 Breakwater',
          owner: 'Nadia Okafor',
          condition: 'Shattered / Frozen at 18:04',
          note: 'Dropped hard onto granite rocks during pursuit.',
          flagged: true,
        },
        {
          episodeNumber: 2,
          sceneNumber: 3,
          location: 'North Quay',
          owner: 'Nadia Okafor',
          condition: 'Pristine / Ticking',
          note: 'Crystal gleams unbroken with no explanation for repair.',
          flagged: true,
        },
        {
          episodeNumber: 3,
          sceneNumber: 6,
          location: 'Pier 9 Overlook',
          owner: 'Nadia Okafor',
          condition: 'Present',
          note: 'Final scene overlook beat.',
          flagged: false,
        },
      ],
    },
    'Harbor Keycard': {
      category: 'Access Credential',
      errorSummary: 'Locked in briefing room tray (EP02-S04) yet used by Liam at Boathouse Annex (EP03-S01) with no handoff.',
      entries: [
        {
          episodeNumber: 1,
          sceneNumber: 2,
          location: 'Maritime Archive',
          owner: 'Elena Vance',
          condition: 'Active',
          note: 'Clipped to Elena’s lanyard.',
          flagged: false,
        },
        {
          episodeNumber: 2,
          sceneNumber: 4,
          location: 'Police Briefing Room',
          owner: 'Nadia Okafor (Secured Tray)',
          condition: 'Restricted',
          note: 'Elena orders the card not to leave the briefing floor.',
          flagged: true,
        },
        {
          episodeNumber: 3,
          sceneNumber: 1,
          location: 'Boathouse Annex',
          owner: 'Liam Sato',
          condition: 'Active (Unexplained Transfer)',
          note: 'Liam unlocks exterior latch with Elena’s card.',
          flagged: true,
        },
      ],
    },
    'Cipher Ledger': {
      category: 'Key Document',
      entries: [
        {
          episodeNumber: 1,
          sceneNumber: 3,
          location: 'St. Jude Hospital Lab (2021)',
          owner: 'Elena Vance & Clara Reyes',
          condition: 'Intact',
          note: 'Placed inside courier box for safekeeping in flashback.',
          flagged: false,
        },
        {
          episodeNumber: 2,
          sceneNumber: 2,
          location: 'Bank Deposit Vault',
          owner: 'Elena Vance',
          condition: 'Wax Seal Broken',
          note: 'Code 7714 discovered in back margin.',
          flagged: false,
        },
        {
          episodeNumber: 3,
          sceneNumber: 4,
          location: 'Sub-Level 4 Vault',
          owner: 'Investigation Team',
          condition: 'Active Evidence',
          note: 'Used to unlock bulkhead keypad.',
          flagged: false,
        },
      ],
    },
  };

  const objectMap = new Map<string, TrackedObject>();

  for (const ep of episodes) {
    for (const scene of ep.scenes) {
      for (const objName of scene.objects) {
        if (!objectMap.has(objName)) {
          const sample = sampleObjectDetails[objName];
          const relatedError = contradictions.find(
            (c) =>
              c.category === 'Object' &&
              (c.title.toLowerCase().includes(objName.toLowerCase()) ||
                c.explanation.toLowerCase().includes(objName.toLowerCase()))
          );
          objectMap.set(objName, {
            name: objName,
            category: sample?.category || 'Story Prop',
            firstSeen: `EP${String(ep.episodeNumber).padStart(2, '0')}-S${String(scene.sceneNumber).padStart(2, '0')}`,
            lastSeen: `EP${String(ep.episodeNumber).padStart(2, '0')}-S${String(scene.sceneNumber).padStart(2, '0')}`,
            currentOwner: sample?.entries[sample.entries.length - 1]?.owner || scene.characters[0] || 'Unassigned',
            hasError: Boolean(relatedError),
            errorSummary: relatedError?.title || sample?.errorSummary,
            history: sample?.entries ? [...sample.entries] : [],
          });
        }

        const item = objectMap.get(objName)!;
        item.lastSeen = `EP${String(ep.episodeNumber).padStart(2, '0')}-S${String(scene.sceneNumber).padStart(2, '0')}`;
        if (!sampleObjectDetails[objName]) {
          item.history.push({
            episodeNumber: ep.episodeNumber,
            sceneNumber: scene.sceneNumber,
            location: scene.location,
            owner: scene.characters[0] || 'Unspecified',
            condition: 'Mentioned',
            note: scene.summary,
            flagged: false,
          });
          item.currentOwner = scene.characters[0] || item.currentOwner;
        }
      }
    }
  }

  return Array.from(objectMap.values()).sort((a, b) => Number(b.hasError) - Number(a.hasError));
}
