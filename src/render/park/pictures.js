/**
 * @file Which pictures a park needs, and bringing them: before it is shown, or after it for what no ride stands of yet.
 * What did not come is asked for again (again.js); until then its lot shows a bandstand (rides.js).
 */
import { nearly } from '../../core/park/newcomers.js';
import { WATER_DAY } from '../../shared/first-days.js';
import { LATER_RIDE_SETS } from '../../shared/later-sets.js';
import { TRAIN_MODELS } from '../trains/index.js';
import { createAgain } from './again.js';

const ALWAYS = ['booth-friend', 'balloons', 'carried', 'stall-light', 'icecream-cone', 'pip', 'rabbit', 'hedgehog', 'penguin', 'mouse', 'mole', 'duck'];

/**
 * @param {Pick<ReturnType<typeof import('./models.js').createModels>, 'need'|'of'>} models
 * @param {{ park: () => import('../../contracts.js').Park, brought: () => void }} own `brought` is told when numbers of pictures may be new
 */
export function createPictures(models, { park, brought }) {
  /** Answers whether all of them came. */
  async function bring(names) {
    const all = await models.need(names);
    brought();
    return all;
  }

  const short = (error) => {
    console.warn('Some pictures did not come', error);
    again.later();
  };

  /**
   * The pictures that this park needs. A later set of which no ride stands yet, one that is known or will soon be given,
   * comes after the park is shown, so that no child waits for it.
   */
  async function need() {
    again.stop();
    const { rides, things, known, trains, hearts, day } = park().state;
    const all = await bring([...ALWAYS, ...rides.map((ride) => ride.kind), ...things.map((thing) => thing.kind),
      ...known.filter((kind) => !LATER_RIDE_SETS.includes(kind)), ...(trains?.length ? TRAIN_MODELS : [])]);
    const ahead = [...known.filter((kind) => LATER_RIDE_SETS.includes(kind)), ...nearly(hearts), ...(day >= WATER_DAY - 1 ? ['lily-boats'] : [])];
    const rest = ahead.filter((kind) => !models.of(kind));
    if (!all) again.later();
    if (rest.length) bring(rest).then((came) => { if (!came) again.later(); }).catch(short);
    else if (all) again.done();
  }

  const again = createAgain(() => need().catch(short));

  return {
    need,
    /** As `need`, for who does not wait for it. */
    ask: () => { need().catch(short); },
    /** Whether something did not come. */
    missing: () => again.waiting,
    stop: again.stop,
  };
}
