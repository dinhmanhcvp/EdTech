'use client';

import React from 'react';
import {SectionTabs, Shell} from '../../components/Shell';
import {ResourceList} from '../../components/ResourceList';

export default function Page() {
  return (
    <Shell>
      <SectionTabs section="content" />
      <ResourceList />
    </Shell>
  );
}
