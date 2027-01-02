const ITEMS = [
  {
    "id": "hase",
    "kind": "driver"
  },
  {
    "id": "kart-classic",
    "kind": "body"
  },
  {
    "id": "paint-sonnengelb",
    "kind": "paint"
  },
  {
    "id": "paint-koralle",
    "kind": "paint"
  },
  {
    "id": "kart-rakete",
    "kind": "body"
  },
  {
    "id": "kart-monster",
    "kind": "body"
  },
  {
    "id": "kart-retro",
    "kind": "body"
  },
  {
    "id": "kart-formel",
    "kind": "body"
  },
  {
    "id": "kart-schwebe",
    "kind": "body"
  },
  {
    "id": "kart-pickup",
    "kind": "body"
  },
  {
    "id": "kart-neon",
    "kind": "body"
  },
  {
    "id": "fuchs",
    "kind": "driver"
  },
  {
    "id": "kart-buggy",
    "kind": "body"
  },
  {
    "id": "paint-gletscherblau",
    "kind": "paint"
  },
  {
    "id": "frosch",
    "kind": "driver"
  },
  {
    "id": "kart-kiste",
    "kind": "body"
  },
  {
    "id": "paint-apfelgruen",
    "kind": "paint"
  },
  {
    "id": "baer",
    "kind": "driver"
  },
  {
    "id": "katze",
    "kind": "driver"
  },
  {
    "id": "paint-werkstattkupfer",
    "kind": "paint"
  },
  {
    "id": "ente",
    "kind": "driver"
  },
  {
    "id": "waschbaer",
    "kind": "driver"
  }
];
export function getCosmeticById(id){return ITEMS.find(item=>item.id===id);}
