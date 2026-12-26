/**
 * Kinship engine. Pure TypeScript, no React, no storage. See ARCHITECTURE.md.
 *
 *   const graph = new FamilyGraph(data);
 *   const relations = buildRelations(graph, viewerId, { today, pack: getTermPack('ml-christian') });
 *   relations.get(id)            // term, line, side, married in, chain
 *   buildHome(graph, relations)  // Home sections (P4)
 *   buildFamilyView(graph, relations, centreId)  // a person's family page
 */
export * from './path';
export * from './category';
export * from './packs';
export * from './terms';
export * from './families';
export * from './english';
export * from './relations';
export * from './labels';
export * from './cards';
export * from './familyView';
export * from './home';
export * from './prompts';
