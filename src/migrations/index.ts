import * as migration_20261207_212642_initial from './20261207_212642_initial';
import * as migration_20261208_035145_lms from './20261208_035145_lms';
import * as migration_20261208_150924_videos from './20261208_150924_videos';

export const migrations = [
  {
    up: migration_20261207_212642_initial.up,
    down: migration_20261207_212642_initial.down,
    name: '20261207_212642_initial',
  },
  {
    up: migration_20261208_035145_lms.up,
    down: migration_20261208_035145_lms.down,
    name: '20261208_035145_lms',
  },
  {
    up: migration_20261208_150924_videos.up,
    down: migration_20261208_150924_videos.down,
    name: '20261208_150924_videos'
  },
];
