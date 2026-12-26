<template>
    <div class="list-items">
        <div v-for="i in items" :key="i.title" class="option-list-item">
            <div class="with-icon">
                <component :is="icon_" />
                <div class="text ellip">
                    {{ i.title }}
                </div>
            </div>
            <div class="item-actions">
                <button
                    type="button"
                    class="icon edit-btn"
                    :title="$t('Settings.General.RootDirs.EditRootDirs')"
                    :aria-label="$t('Settings.General.RootDirs.EditRootDirs')"
                    @click="modal.showSetRootDirsModal()"
                >
                    <EditSvg class="edit-svg" />
                </button>
                <button type="button" class="icon delete-btn" @click="i.action">
                    <DeleteSvg class="delete-svg" />
                </button>
            </div>
        </div>
        <div v-if="!items.length" class="option-list-item empty-state">
            <span class="empty-text">{{ $t('Settings.List.RootNotConfigured') }}</span>
            <button type="button" class="configure-btn btn-active" @click="modal.showSetRootDirsModal()">
                {{ $t('Settings.General.RootDirs.ConfigureRootDirs') }}
            </button>
        </div>
    </div>
</template>

<script setup lang="ts">
import DeleteSvg from '@/assets/icons/figma/delete.svg'
import EditSvg from '@/assets/icons/figma/edit.svg'
import FolderSvg from '@/assets/icons/folder.svg'
import useModal from '@/stores/modal'

const modal = useModal()

const props = defineProps<{
    items: {
        title: string
        action: () => void
    }[]
    icon: 'folder'
}>()

function getIcon() {
    switch (props.icon) {
        case 'folder':
            return FolderSvg

        default:
            return FolderSvg
    }
}

const icon_ = getIcon()
</script>

<style lang="scss">
.setting-item.is-list {
    display: block !important;

    .list-items {
        border: var(--layout-panel-border);
        border-radius: $small;
        margin-top: 1rem;
        overflow: hidden;
        padding: 1rem 0;
    }

    .option-list-item {
        padding: $small 1rem;
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 1rem;

        &.empty-state {
            flex-wrap: wrap;
        }

        .empty-text {
            color: var(--color-neutral-300);
        }

        .configure-btn {
            background-color: var(--color-neutral-white);
            color: var(--color-background);
            font-weight: 700;

            &:hover {
                background-color: var(--color-neutral-100);
            }
        }

        svg {
            flex-shrink: 0;
            width: 1.25rem;
            display: block;
        }

        svg.edit-svg {
            width: 18px;
            height: 18px;
            color: var(--color-neutral-300);
            transition: color 0.15s ease-out;
        }

        svg.delete-svg {
            width: 1.06rem;
            height: 1.06rem;
            color: var(--color-error-300);
        }

        .with-icon {
            display: flex;
            gap: $small;
            align-items: center;
            font-family: 'SF Mono', monospace;
            font-weight: 500;
            font-size: 0.9rem;
            min-width: 0;

            @include smallPhones {
                font-size: $medium;
            }
        }

        .item-actions {
            display: flex;
            align-items: center;
            gap: 0.75rem;
            flex-shrink: 0;
        }

        .icon {
            cursor: pointer;
            background: transparent;
            border: none;
            padding: 0;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            height: auto;
            width: auto;
        }

        .edit-btn:hover svg.edit-svg {
            color: var(--color-neutral-white);
        }
    }
}
</style>
