import { createFolderStructure, type FolderStructureConfig } from 'eslint-plugin-project-structure';

import { readContexts, readEntities } from '../contexts.js';
import type { IResolvedDddOptions } from '../options.js';
import type { FolderRule } from './artifact.js';
import { applicationLayer } from './application.js';
import { domainLayer } from './domain.js';
import { infrastructureLayer } from './infrastructure.js';
import { presentationLayer } from './presentation.js';
import { transportLayer } from './transport.js';

/** Files placed directly in `src/`, `src/contexts/` or a context folder wire the application (DDD-24). */
const COMPOSITION_ROOT_FILE: FolderRule = { name: '{kebab-case}(.{kebab-case})?.(ts|tsx|mts|cts)' };

/** Placeholder for a folder whose content a later rule set defines. */
const anyContent = (name: string): FolderRule => ({ name, children: [] });

/**
 * Library (kit) layer: only the skeleton is enforced, the interior is free (issue #30). A kit
 * library declares its own kind folders (`aggregate-root/`, `querying/`, …) and file names; the
 * layer name and the import boundaries are what this package guarantees (DDD-31). Every layer rule
 * built by `layers` carries a literal name.
 */
function kitLayer(layer: FolderRule): FolderRule {
  return { name: layer.name as string, children: [] };
}

function layers(options: IResolvedDddOptions, targets: string[], entities: string[]): FolderRule[] {
  return [
    domainLayer,
    applicationLayer(entities),
    infrastructureLayer(options, targets),
    ...options.drivingLayers.map((layer) => (layer === 'transport' ? transportLayer(entities) : presentationLayer)),
  ];
}

function contextFolder(options: IResolvedDddOptions, name: string, targets: string[], entities: string[]): FolderRule {
  return { name, children: [COMPOSITION_ROOT_FILE, ...layers(options, targets, entities)] };
}

/** Shared kernel: layered like a context, never adapting to a context (DDD-24). */
function sharedFolder(options: IResolvedDddOptions): FolderRule {
  return { name: 'shared', children: layers(options, [], readEntities(options.root, 'shared')) };
}

/**
 * One tree per existing context, so each one knows its valid adapter targets (DDD-21) and
 * its entities (DDD-19). Without contexts on disk, a generic kebab-case context is accepted.
 */
function contextFolders(options: IResolvedDddOptions): FolderRule[] {
  const contexts = readContexts(options.root);
  if (contexts.length === 0) return [contextFolder(options, '{kebab-case}', [], [])];
  return contexts.map((context) =>
    contextFolder(
      options,
      context,
      contexts.filter((other) => other !== context),
      readEntities(options.root, `contexts/${context}`),
    ),
  );
}

/**
 * Application: contexts, shared kernel and core (DDD-24). Library: the layer skeleton directly in
 * `src/`, with a free interior (issue #30).
 */
function topLevel(options: IResolvedDddOptions): FolderRule[] {
  if (options.layout === 'library') return layers(options, [], []).map(kitLayer);
  return [
    { name: 'contexts', children: [COMPOSITION_ROOT_FILE, ...contextFolders(options)] },
    sharedFolder(options),
    // Technical cross-cutting code with no business meaning; free layout (DDD-24).
    anyContent('core'),
  ];
}

export function folderStructure(options: IResolvedDddOptions): FolderStructureConfig {
  return createFolderStructure({
    projectRoot: options.root,
    structureRoot: 'src',
    longPathsInfo: false,
    structure: [
      COMPOSITION_ROOT_FILE,
      ...topLevel(options),
      // The framework's routing folder; its layout follows the framework (NEXT-1, ASTRO-5).
      ...(options.routes ? [anyContent(options.routes)] : []),
    ],
  });
}
