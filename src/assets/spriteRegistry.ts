import {CHEF_APPEARANCES, CUSTOMER_APPEARANCES} from '../game/config';
import {CrateIngredient, FacingDirection} from '../game/types';
import {
  createCarriedDeadCustomerSprite,
  createCharacterSprite,
  createDeadCustomerSprite,
  createDoughBagSprite,
  createDoughIconSprite,
  createFloorTileSprite,
  createGrinderCrankIconSprite,
  createInspectorSprite,
  createOvenReadyPizzaIconSprite,
  createPizzaLayerSprite,
  createPortionSprite,
  createPropSprite,
  createRecoveryWorkerSprite,
  createSauceBottleSprite,
  createSauceIconSprite,
  InspectorSpritePose,
  PixelSprite,
} from './pixelSprites';

/**
 * Modular Sprite Registry:
 * Maps logical sprite keys to cached offscreen pixel-art canvases.
 * External PNG sprite assets (e.g. Restaurant Kitchen Starter / Restaurant Diner Starter)
 * can override any key at runtime via registerExternalSprite() without modifying gameplay code.
 */
class SpriteRegistry {
  private sprites: Record<string, PixelSprite> = {};
  private initialized = false;

  public ensureInitialized(): void {
    if (this.initialized) return;
    this.initialized = true;

    // Floors
    this.sprites['floor_dining'] = createFloorTileSprite('dining');
    this.sprites['floor_kitchen'] = createFloorTileSprite('kitchen');
    this.sprites['floor_welcome_mat'] = createFloorTileSprite('welcome_mat');
    this.sprites['floor_wait_rug'] = createFloorTileSprite('wait_rug');

    // Static Props & Stations
    const propKinds = [
      'BENCH_WAITING',
      'PLANT_OLIVE',
      'TABLE_DINING',
      'CHAIR_DINING_BACK',
      'CHAIR_DINING_SEAT',
      'DIVIDER_MENU',
      'DIVIDER_WALL',
      'COUNTER_SERVING',
      'COUNTER_REGISTER',
      'PREP_BENCH',
      'COUNTER_PEEL',
      'STORAGE_DOUGH',
      'STORAGE_SAUCE',
      'CRATE_CHEESE',
      'CRATE_MEAT',
      'CRATE_SAUSAGE',
      'OVEN_BRICK',
      'FIREWOOD_STACK',
      'GRINDER_MACHINE',
      'GRINDER_OUTPUT_TRAY',
    ];
    for (const kind of propKinds) {
      this.sprites[`prop_${kind}`] = createPropSprite(kind);
    }

    // Modular Pizza Layers
    this.sprites['pizza_dough'] = createPizzaLayerSprite('dough');
    this.sprites['pizza_sauce'] = createPizzaLayerSprite('sauce');
    this.sprites['pizza_cheese'] = createPizzaLayerSprite('cheese');
    this.sprites['pizza_meat'] = createPizzaLayerSprite('meat');
    this.sprites['pizza_sausage'] = createPizzaLayerSprite('sausage');
    this.sprites['pizza_baked'] = createPizzaLayerSprite('baked_crust');

    // Physical Containers (5 fill states: 0..4)
    for (const fill of [0, 1, 2, 3, 4] as const) {
      this.sprites[`bottle_fill_${fill}`] = createSauceBottleSprite(fill);
      this.sprites[`bag_fill_${fill}`] = createDoughBagSprite(fill);
    }

    // Physical Ingredient Portions & Machine Output Icons
    for (const ing of ['cheese', 'meat', 'sausage'] as CrateIngredient[]) {
      this.sprites[`portion_${ing}`] = createPortionSprite(ing);
    }
    this.sprites['icon_dough'] = createDoughIconSprite();
    this.sprites['icon_sauce'] = createSauceIconSprite();
    this.sprites['icon_oven_pizza'] = createOvenReadyPizzaIconSprite();
    this.sprites['icon_grinder_crank'] = createGrinderCrankIconSprite();

    // Chef Sprites (3 distinct team variants)
    const facings: FacingDirection[] = ['SE', 'SW', 'NE', 'NW'];
    const chefPoses: Array<'stand' | 'walk'> = ['stand', 'walk'];
    for (const chefAppearance of CHEF_APPEARANCES) {
      for (const facing of facings) {
        for (const pose of chefPoses) {
          for (const holding of [false, true]) {
            const frames: Array<0 | 1> = pose === 'walk' ? [0, 1] : [0];
            for (const frame of frames) {
              const holdTag = holding ? '_hold' : '';
              this.sprites[`chef_${chefAppearance.variantIndex}_${facing}_${pose}${holdTag}_${frame}`] =
                createCharacterSprite({
                  role: 'chef',
                  facing,
                  pose,
                  holding,
                  frame,
                  chefAppearance,
                });
            }
          }
        }
      }
    }

    // Customer Sprites (variants)
    for (const appearance of CUSTOMER_APPEARANCES) {
      for (const facing of facings) {
        for (const pose of ['stand', 'walk', 'sit'] as const) {
          for (const holding of [false, true]) {
            const frames: Array<0 | 1> = pose === 'walk' ? [0, 1] : [0];
            for (const frame of frames) {
              const holdTag = holding ? '_hold' : '';
              const key = `customer_${appearance.variantIndex}_${facing}_${pose}${holdTag}_${frame}`;
              this.sprites[key] = createCharacterSprite({
                role: 'customer',
                facing,
                pose,
                holding,
                frame,
                appearance,
              });
            }
          }
        }
      }

      // Deceased customer sprite per appearance variant (seated & carried)
      this.sprites[`dead_customer_${appearance.variantIndex}`] = createDeadCustomerSprite(appearance);
      this.sprites[`carried_dead_customer_${appearance.variantIndex}`] =
        createCarriedDeadCustomerSprite(appearance);
    }

    // Recovery worker sprites
    for (const facing of facings) {
      for (const pose of ['stand', 'walk'] as const) {
        for (const carrying of [false, true]) {
          const frames: Array<0 | 1> = pose === 'walk' ? [0, 1] : [0];
          for (const frame of frames) {
            const carryTag = carrying ? '_carry' : '';
            this.sprites[`recovery_${facing}_${pose}${carryTag}_${frame}`] = createRecoveryWorkerSprite({
              facing,
              pose,
              carrying,
              frame,
            });
          }
        }
      }
    }

    // Health Inspector sprites (all behavior & locomotion poses)
    const inspectorPoses: InspectorSpritePose[] = [
      'stand',
      'walk',
      'sit',
      'eat',
      'impatient',
      'notes',
      'investigate_stand',
      'investigate_walk',
      'shocked',
    ];
    for (const facing of facings) {
      for (const pose of inspectorPoses) {
        const frames: Array<0 | 1> =
          pose === 'stand' || pose === 'sit' || pose === 'investigate_stand' ? [0] : [0, 1];
        for (const frame of frames) {
          this.sprites[`inspector_${facing}_${pose}_${frame}`] = createInspectorSprite({
            facing,
            pose,
            frame,
          });
        }
      }
    }
  }

  public get(key: string): PixelSprite | undefined {
    this.ensureInitialized();
    return this.sprites[key];
  }

  public getAll(): Record<string, PixelSprite> {
    this.ensureInitialized();
    return this.sprites;
  }

  /**
   * Drop-in hook for replacing any placeholder sprite with an external PNG sprite asset.
   */
  public registerExternalSprite(
    key: string,
    img: HTMLImageElement,
    anchorX: number,
    anchorY: number,
  ): void {
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const ctx = c.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, 0, 0);
    this.sprites[key] = {
      canvas: c,
      width: img.width,
      height: img.height,
      anchorX,
      anchorY,
    };
  }
}

export const spriteRegistry = new SpriteRegistry();
