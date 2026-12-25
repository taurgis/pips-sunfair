/**
 * @file What the bake writes into a shape besides its places, colours and normals, read by the painter.
 */

/**
 * The part of a shape that a picture made from it leaves out (render/gl/print-shaders.js): what moves on a stall, and the
 * fence of a ride, which the picture draws from the shared piece instead (render/gl/fence.js).
 */
export const LEFT_OUT = 255;

/** The part of a stall's shape that is the string of lamps: a picture of its own, over the stall in the evening. */
export const LIT = 254;

/** What the model calls floor (`floor` in art/kit) and belongs to no part: a picture of its own, under who stands on it. */
export const FLOOR_PART = 253;

/**
 * A painted cloth of a stage, which has only a front (+z of its model): it is drawn as all of it, and throws the shadow of
 * a turned view only while that front is seen (render/gl/print-shaders.js).
 */
export const CUT_PART = 252;

/** So far apart stand the posts of a ride's fence, in tiles; and how high its two rails run. */
export const FENCE_POSTS = 0.34;
export const FENCE_RAILS = [0.13, 0.25];
